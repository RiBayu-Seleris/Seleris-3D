import { CloseCode, Room } from '@colyseus/core'
import type { Anchor } from '../../shared/anchors.ts'
import { parseClientMessage, PROTOCOL_VERSION, type ServerMessage } from '../../shared/protocol.ts'
import type { Admissions } from './admissions.ts'
import { Avatars, takeMessageToken, type ConnectedAvatar, type ZoneClient, type ZoneState } from './avatars.ts'
import type { Guest } from './sessions.ts'
import type { Invitation } from './storage.ts'
import {
  INVITATION_CHANNEL, JoinRejection, MESSAGE_CHANNEL, REPLACED, RESERVATION_SECONDS, TRAVEL_SEAT_CHANNEL,
  type Destination,
} from './wire.ts'
import { zoneSpawn, zoneWalk } from './zone-geometry.ts'

const ABUSE_LIMIT = 5
const WARP_LIMIT = 2
const WARP_WINDOW_MS = 1000

export class ZoneRoom extends Room<{ state: ZoneState; client: ZoneClient }> {
  private admissions!: Admissions
  private avatars!: Avatars
  private anchors?: ReadonlyMap<string, Anchor>
  private readonly seatIds = new Set<string>()
  private readonly holds = new Map<string, number>()
  destination!: Destination

  onCreate(options: { admissions?: Admissions; destination?: Destination }): void {
    const { admissions, destination } = options
    if (!admissions || !destination) throw new Error('missing room configuration')
    const { world, geometry } = admissions
    const zone = world.zones.find((entry) => entry.id === destination.zoneId && entry.visibility === 'public')
    if (!zone || (zone.kind === 'meeting') !== Boolean(destination.meetingId)) throw new Error('invalid room destination')
    this.admissions = admissions
    this.destination = destination
    const { capacity, spawn } = world
    this.anchors = geometry.anchorsByZone.get(zone.id)
    const body = zoneSpawn(zone, spawn, this.anchors?.values().next().value)
    this.avatars = new Avatars(capacity.interest, body, zoneWalk(zone, geometry.walkGrid))
    for (const seat of world.seats) if (seat.zoneId === zone.id) this.seatIds.add(seat.id)

    this.state = this.avatars.state
    this.autoDispose = false
    this.maxClients = capacity.instance.hardLimit
    this.seatReservationTimeout = RESERVATION_SECONDS
    this.maxMessagesPerSecond = 120
    this.patchRate = 1000 / capacity.patchHz
    this.setSimulationInterval(() => {
      const start = performance.now()
      this.avatars.tick(start)
      admissions.metrics.tick(performance.now() - start)
    }, 1000 / capacity.tickHz)
    this.onMessage(MESSAGE_CHANNEL, (client, raw) => this.receive(client, raw))
    this.onMessage('*', (client) => this.receive(client, undefined))
  }

  onUnhandledMessage(client: ZoneClient): Promise<void> {
    return this.receive(client, undefined)
  }

  async onJoin(client: ZoneClient, options: { guestId?: string }): Promise<void> {
    await this.admissions.enter(this, client, options.guestId)
  }

  async onLeave(client: ZoneClient, code?: number): Promise<void> {
    const guestId = client.userData?.sessionId
    if (!guestId) return
    const dropped = code === undefined || code === CloseCode.NORMAL_CLOSURE || code === CloseCode.GOING_AWAY
      || code === CloseCode.NO_STATUS_RECEIVED || code === CloseCode.ABNORMAL_CLOSURE
    const preserve = dropped || (code === REPLACED && this.avatars.get(guestId)?.preserveOnReplace)
    const graceMs = this.admissions.world.capacity.allocation.reconnectGraceMs
    const until = preserve && graceMs > 0 ? Date.now() + graceMs : undefined
    if (this.avatars.detach(guestId, client, until)) await this.admissions.depart(this.roomId, guestId, client.sessionId, until)
  }

  onDispose(): void {
    this.admissions.remove(this.roomId)
  }

  hold(guestId: string, expiresAt: number): void {
    this.holds.set(guestId, expiresAt)
  }

  release(guestId: string): void {
    this.holds.delete(guestId)
  }

  occupancy(now: number): number {
    return this.avatars.occupancy(now, this.holds)
  }

  hasMember(guestId: string, now: number): boolean {
    return this.avatars.has(guestId, now)
  }

  connection(guestId: string): string | undefined {
    return this.avatars.get(guestId)?.client.sessionId
  }

  attach(client: ZoneClient, guest: Guest): void {
    this.avatars.attach(client, guest)
    this.sendMessage(client, {
      type: 'welcome', protocolVersion: PROTOCOL_VERSION, sessionId: guest.sessionId,
      instanceId: this.roomId, world: this.admissions.publicWorld,
    })
  }

  evict(guestId: string, connectionId: string, preserve: boolean): void {
    const record = this.avatars.get(guestId)
    if (record?.client.sessionId === connectionId) record.preserveOnReplace = preserve
    this.kickClient(connectionId, REPLACED, 'session replaced')
  }

  deliver(invitation: Invitation, connectionId: string): boolean {
    const target = this.avatars.get(invitation.targetId)?.client
    if (target?.sessionId !== connectionId) return false
    target.send(INVITATION_CHANNEL, invitation)
    return true
  }

  private sendMessage(client: ZoneClient, message: ServerMessage): void {
    client.send(MESSAGE_CHANNEL, message)
  }

  private recordAbuse(record: ConnectedAvatar, invalid: boolean, rateLimited = false): void {
    if (invalid) this.admissions.metrics.invalidMessages++
    if (rateLimited) this.admissions.metrics.rateLimitedMessages++
    if (++record.strikes >= ABUSE_LIMIT) this.kickClient(record.client.sessionId, CloseCode.WITH_ERROR, 'message abuse')
    else if (!invalid) this.sendMessage(record.client, { type: 'rejected', reason: 'rate', retryAfterMs: 1000 })
  }

  private warp(sessionId: string, record: ConnectedAvatar, anchorId: string, now: number): void {
    const anchor = this.anchors?.get(anchorId)
    const { recentWarps } = record
    if (!anchor || (recentWarps.length === WARP_LIMIT && now - recentWarps[0] < WARP_WINDOW_MS)) {
      this.recordAbuse(record, true)
      return
    }
    if (recentWarps.length === WARP_LIMIT) recentWarps.shift()
    recentWarps.push(now)
    this.avatars.warp(sessionId, record, anchor, now)
  }

  private async receive(client: ZoneClient, raw: unknown): Promise<void> {
    const guest = client.userData
    const record = guest && this.avatars.get(guest.sessionId)
    if (!guest || record?.client !== client) return
    const message = parseClientMessage(raw)
    const now = performance.now()
    const allowed = takeMessageToken(record, now)
    if (!message || !allowed) {
      this.recordAbuse(record, !message || message.type === 'warp', !allowed)
      return
    }

    try {
      switch (message.type) {
        case 'move':
          if (message.seq > (record.motion?.seq ?? record.lastAck)) record.motion = { ...message, receivedAt: now }
          break
        case 'warp':
          this.warp(guest.sessionId, record, message.anchorId, now)
          break
        case 'ping':
          this.sendMessage(client, { type: 'pong', sentAt: message.sentAt, serverAt: Date.now() })
          break
        case 'seat':
          if ((message.seatId !== null && !this.seatIds.has(message.seatId))
            || !this.avatars.claim(guest.sessionId, record, message.seatId)) throw new JoinRejection('invalid')
          break
        case 'travel': {
          const portal = this.admissions.publicWorld.portals.find((entry) =>
            entry.id === message.portalId && entry.from === this.destination.zoneId)
          if (!portal) throw new JoinRejection('invalid')
          const ticket = await this.admissions.reserve(guest, { zoneId: portal.to }, client.sessionId)
          this.sendMessage(client, { type: 'redirect', instanceId: ticket.reservation.roomId, reason: 'travel' })
          client.send(TRAVEL_SEAT_CHANNEL, ticket)
          break
        }
        case 'invite':
          await this.admissions.invite(guest, client.sessionId, message.targetId, message.zoneId)
          break
      }
    } catch (error) {
      if (!(error instanceof JoinRejection)) throw error
      this.sendMessage(client, error.messageBody())
    }
  }
}
