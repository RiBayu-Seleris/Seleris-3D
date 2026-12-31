import { randomUUID } from 'node:crypto'
import { ErrorCode, matchMaker, ServerError } from '@colyseus/core'
import { capacityState } from '../../shared/capacity.ts'
import { projectPublicWorld } from '../../shared/world/publicProjection.ts'
import type { WorldConfig } from '../../shared/world/types.ts'
import { Allocator, type Instance } from './allocator.ts'
import type { ZoneClient } from './avatars.ts'
import { MeetingAccess } from './meetings.ts'
import type { Metrics } from './metrics.ts'
import type { Guest } from './sessions.ts'
import type { InvitationStore, Location, MeetingStore, Presence } from './storage.ts'
import {
  destinationKey, INSTANCE_RETRY_MS, JoinRejection, RESERVATION_SECONDS, type Destination, type JoinRequest, type JoinResult,
} from './wire.ts'
import type { WorldGeometry } from './world-geometry.ts'
import { ZoneRoom } from './zone-room.ts'

export const ROOM_NAME = 'zone'

interface ZoneInstance extends Instance {
  room: ZoneRoom
  listing: Awaited<ReturnType<typeof matchMaker.createRoom>>
}

interface Ticket {
  guest: Guest
  instance: ZoneInstance
  result: JoinResult
}

export class Admissions {
  readonly publicWorld
  private readonly instances: Allocator<ZoneInstance>
  private readonly meetings: MeetingAccess
  private readonly pending = new Map<string, Ticket>()
  private work: Promise<unknown> = Promise.resolve()
  private closing = false

  constructor(
    readonly world: WorldConfig,
    readonly geometry: WorldGeometry,
    readonly metrics: Metrics,
    private readonly presence: Presence,
    meetingStore: MeetingStore,
    invitations: InvitationStore,
  ) {
    this.publicWorld = projectPublicWorld(world)
    this.instances = new Allocator(world.capacity)
    this.meetings = new MeetingAccess(this.publicWorld, meetingStore, invitations)
  }

  get instanceCount(): number {
    return this.instances.size
  }

  reserve(guest: Guest, request: JoinRequest, fromConnection?: string): Promise<JoinResult> {
    return this.serial(async () => {
      if (this.closing) throw new JoinRejection('capacity', INSTANCE_RETRY_MS)
      const now = Date.now()
      const location = await this.currentLocation(guest.sessionId, now)
      if (fromConnection && (location?.connectionId !== fromConnection || location.reconnectUntil !== undefined)) {
        throw new JoinRejection('auth')
      }
      const admission = await this.meetings.authorize(guest, request, location)
      const pending = this.pending.get(guest.sessionId)
      if (pending && pending.result.expiresAt > now) {
        throw new JoinRejection('capacity', pending.result.expiresAt - now)
      }
      if (pending) this.clearTicket(pending, now)

      const destination = admission.destination
      const key = destinationKey(destination)
      const previous = location && this.instances.get(location.instanceId)
      const instance = (previous?.key === key ? previous : undefined)
        ?? (destination.meetingId ? this.instances.first(key) : this.instances.leastLoadedOpen(key, now))
        ?? await this.create(destination, now)

      const ownsSlot = instance.room.hasMember(guest.sessionId, now)
      if (!ownsSlot && capacityState(instance.occupancy(now), this.world.capacity) === 'full') {
        throw new JoinRejection('capacity', INSTANCE_RETRY_MS)
      }
      const replaced = instance.room.connection(guest.sessionId)
      if (replaced && instance.room.hasReachedMaxClients()) instance.room.evict(guest.sessionId, replaced, true)

      const expiresAt = Date.now() + RESERVATION_SECONDS * 1000
      const reservation = await matchMaker.reserveSeatFor(instance.listing, { guestId: guest.sessionId }, {
        sessionId: randomUUID(),
      }).catch(() => { throw new JoinRejection('capacity', INSTANCE_RETRY_MS) })
      await this.meetings.commit(guest, admission)
      const result = { ...destination, reservation, expiresAt }
      this.pending.set(guest.sessionId, { guest, instance, result })
      instance.room.hold(guest.sessionId, expiresAt)
      this.instances.touch(instance.id, Date.now())
      return result
    })
  }

  enter(room: ZoneRoom, client: ZoneClient, guestId: string | undefined): Promise<void> {
    return this.serial(async () => {
      const pending = guestId ? this.pending.get(guestId) : undefined
      const now = Date.now()
      if (this.closing || !pending || pending.instance.room !== room || pending.result.expiresAt <= now
        || pending.result.reservation.sessionId !== client.sessionId) {
        throw new ServerError(ErrorCode.MATCHMAKE_EXPIRED, 'seat reservation expired')
      }
      const guest = pending.guest
      const previous = await this.presence.activate(guest.sessionId, {
        ...room.destination, instanceId: room.roomId, connectionId: client.sessionId,
      })
      room.attach(client, guest)
      this.clearTicket(pending, now)
      if (previous && previous.connectionId !== client.sessionId) {
        this.instances.get(previous.instanceId)?.room.evict(guest.sessionId, previous.connectionId, false)
      }
    })
  }

  depart(instanceId: string, guestId: string, connectionId: string, reconnectUntil?: number): Promise<void> {
    this.instances.touch(instanceId, Date.now())
    return this.presence.leave(guestId, connectionId, reconnectUntil)
  }

  invite(guest: Guest, connectionId: string, targetId: string, zoneId: string): Promise<void> {
    return this.serial(async () => {
      const now = Date.now()
      const source = await this.currentLocation(guest.sessionId, now)
      if (source?.connectionId !== connectionId || source.reconnectUntil !== undefined) throw new JoinRejection('auth')
      const target = await this.currentLocation(targetId, now)
      const room = target && this.instances.get(target.instanceId)?.room
      if (!target || !room || target.reconnectUntil !== undefined) throw new JoinRejection('invalid')
      const invitation = await this.meetings.invite(guest.sessionId, targetId, zoneId, source)
      if (!room.deliver(invitation, target.connectionId)) throw new JoinRejection('invalid')
    })
  }

  remove(instanceId: string): void {
    this.instances.remove(instanceId)
  }

  sweep(): Promise<void> {
    return this.serial(async () => {
      if (this.closing) return
      const now = Date.now()
      for (const ticket of this.pending.values()) if (ticket.result.expiresAt <= now) this.clearTicket(ticket, now)
      const idle = this.instances.drain(now)
      await Promise.all([this.presence.expire(now), this.meetings.expire(now), ...idle.map(({ room }) => room.disconnect())])
    })
  }

  async close(): Promise<void> {
    this.closing = true
    await this.work
  }

  private async currentLocation(guestId: string, now: number): Promise<Location | undefined> {
    const location = await this.presence.get(guestId, now)
    return location && this.instances.get(location.instanceId)?.room.hasMember(guestId, now) ? location : undefined
  }

  private async create(destination: Destination, now: number): Promise<ZoneInstance> {
    const listing = await matchMaker.createRoom(ROOM_NAME, { destination })
    const room = matchMaker.getLocalRoomById(listing.roomId)
    if (!(room instanceof ZoneRoom)) throw new Error('matchmaker did not create a local zone room')
    const instance = { id: listing.roomId, key: destinationKey(destination), listing, room, occupancy: room.occupancy.bind(room) }
    this.instances.add(instance, now)
    this.metrics.instancesCreated++
    return instance
  }

  private clearTicket(ticket: Ticket, now: number): void {
    this.pending.delete(ticket.guest.sessionId)
    ticket.instance.room.release(ticket.guest.sessionId)
    this.instances.touch(ticket.instance.id, now)
  }

  private serial<T>(run: () => Promise<T>): Promise<T> {
    const result = this.work.then(run)
    this.work = result.catch(() => undefined)
    return result
  }
}
