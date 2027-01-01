import type { Client } from '@colyseus/core'
import { MapSchema, Schema, StateView, type, view } from '@colyseus/schema'
import type { InterestConfig } from '../../shared/capacity.ts'
import { DEFAULT_MOVE_LIMITS, stepBody, wrapAngle, type BodyState, type MoveIntent, type StepConstraint } from '../../shared/movement.ts'
import type { ServerMessage } from '../../shared/protocol.ts'
import { SpatialGrid } from './aoi.ts'
import type { Guest } from './sessions.ts'
import { MESSAGE_CHANNEL } from './wire.ts'

const INPUT_EXPIRY_MS = 250
const MESSAGES_PER_SECOND = 40
const BURST = 40

class Avatar extends Schema {
  @type('string') displayName = ''
  @type('float64') x = 0
  @type('float64') z = 0
  @type('float64') yaw = 0
  @type('string') seatId = ''
  @type('float32') facing = 0
}

export class ZoneState extends Schema {
  @view() @type({ map: Avatar }) avatars = new MapSchema<Avatar>()
}

export type ZoneClient = Client<{ userData: Guest; messages: {
  message: ServerMessage
  invitation: unknown
  'travel-seat': unknown
} }>

export interface ConnectedAvatar {
  client: ZoneClient
  avatar: Avatar
  view: StateView
  visible: Map<string, Avatar>
  lastTick: number
  motion?: { seq: number; intent: MoveIntent; receivedAt: number }
  lastAck: number
  tokens: number
  lastRefill: number
  recentWarps: number[]
  strikes: number
  preserveOnReplace: boolean
}

export class Avatars {
  readonly state = new ZoneState()
  private readonly live = new Map<string, ConnectedAvatar>()
  private readonly detached = new Map<string, { pose: BodyState & { facing: number }; until: number }>()
  private readonly seats = new Map<string, string>()
  private readonly grid: SpatialGrid

  constructor(private readonly interest: InterestConfig, private readonly spawn: BodyState, private readonly walk: StepConstraint) {
    this.grid = new SpatialGrid(interest.cellSize)
  }

  get(sessionId: string): ConnectedAvatar | undefined {
    return this.live.get(sessionId)
  }

  has(sessionId: string, now: number): boolean {
    return this.live.has(sessionId) || (this.detached.get(sessionId)?.until ?? 0) > now
  }

  occupancy(now: number, holds: ReadonlyMap<string, number>): number {
    let count = this.live.size
    for (const [id, record] of this.detached) {
      if (record.until <= now) this.detached.delete(id)
      else count++
    }
    for (const [id, until] of holds) if (until > now && !this.has(id, now)) count++
    return count
  }

  attach(client: ZoneClient, guest: Guest): void {
    const id = guest.sessionId
    const previous = this.live.get(id)
    const saved = this.detached.get(id)
    const pose = previous?.avatar ?? (saved && saved.until > Date.now() ? saved.pose : undefined)
    const { x, z, yaw } = pose ?? this.spawn
    if (previous) this.removeLive(id, previous)
    this.detached.delete(id)
    const avatar = new Avatar().assign({ x, z, yaw, facing: pose?.facing ?? yaw, displayName: guest.displayName })
    const view = new StateView()
    const now = performance.now()
    client.userData = guest
    client.view = view
    this.live.set(id, {
      client, avatar, view, visible: new Map(), lastTick: now, lastAck: -1,
      tokens: BURST, lastRefill: now, recentWarps: [], strikes: 0, preserveOnReplace: false,
    })
    this.state.avatars.set(id, avatar)
    this.grid.set(id, avatar)
    this.refreshViews()
  }

  detach(sessionId: string, client: ZoneClient, reconnectUntil?: number): boolean {
    const record = this.live.get(sessionId)
    if (record?.client !== client) return false
    if (reconnectUntil !== undefined) {
      const { x, z, yaw, facing } = record.avatar
      this.detached.set(sessionId, { pose: { x, z, yaw, facing }, until: reconnectUntil })
    }
    this.removeLive(sessionId, record)
    this.refreshViews()
    return true
  }

  claim(sessionId: string, record: ConnectedAvatar, seatId: string | null): boolean {
    const owner = seatId ? this.seats.get(seatId) : undefined
    if (owner && owner !== sessionId) return false
    if (record.avatar.seatId) this.seats.delete(record.avatar.seatId)
    if (seatId) this.seats.set(seatId, sessionId)
    record.avatar.seatId = seatId ?? ''
    return true
  }

  warp(sessionId: string, record: ConnectedAvatar, { x, z, yaw }: BodyState, now: number): void {
    const seq = record.motion?.seq ?? record.lastAck
    record.motion = undefined
    record.lastTick = now
    this.claim(sessionId, record, null)
    record.avatar.assign({ x, z, yaw, facing: yaw })
    this.grid.set(sessionId, record.avatar)
    this.refreshViews()
    this.acknowledge(record, seq)
  }

  tick(now: number): void {
    for (const [id, record] of this.live) {
      const { avatar, motion } = record
      const dt = Math.min((now - record.lastTick) / 1000, DEFAULT_MOVE_LIMITS.maxStepSeconds)
      record.lastTick = now
      if (!motion) continue
      const newIntent = record.lastAck !== motion.seq
      if (!avatar.seatId && (newIntent || now - motion.receivedAt <= INPUT_EXPIRY_MS)) {
        avatar.assign(stepBody(avatar, motion.intent, dt, DEFAULT_MOVE_LIMITS, this.walk))
        const { facing } = motion.intent
        avatar.facing = facing === undefined ? avatar.yaw : wrapAngle(facing)
        this.grid.set(id, avatar)
      }
      if (newIntent) this.acknowledge(record, motion.seq)
    }
    this.refreshViews()
  }

  private acknowledge(record: ConnectedAvatar, seq: number): void {
    const { x, z, yaw } = record.avatar
    record.lastAck = seq
    record.client.send(MESSAGE_CHANNEL, { type: 'ack', seq: Math.max(0, seq), x, z, yaw })
  }

  private removeLive(id: string, record: ConnectedAvatar): void {
    this.live.delete(id)
    for (const other of this.live.values()) {
      if (other.visible.delete(id)) other.view.remove(record.avatar)
    }
    this.grid.delete(id)
    this.state.avatars.delete(id)
    if (record.avatar.seatId) this.seats.delete(record.avatar.seatId)
  }

  private refreshViews(): void {
    const { viewRadius, maxVisiblePeers } = this.interest
    for (const [id, record] of this.live) {
      const ids = new Set([id, ...this.grid.nearest(id, record.avatar, viewRadius, maxVisiblePeers)])
      for (const [visibleId, visibleAvatar] of record.visible) {
        if (!ids.has(visibleId)) {
          record.view.remove(visibleAvatar)
          record.visible.delete(visibleId)
        }
      }
      for (const visibleId of ids) {
        if (record.visible.has(visibleId)) continue
        const avatar = this.live.get(visibleId)?.avatar
        if (avatar) {
          record.view.add(avatar)
          record.visible.set(visibleId, avatar)
        }
      }
    }
  }
}

export function takeMessageToken(record: ConnectedAvatar, now: number): boolean {
  record.tokens = Math.min(BURST, record.tokens + (now - record.lastRefill) * MESSAGES_PER_SECOND / 1000)
  record.lastRefill = now
  if (record.tokens < 1) return false
  record.tokens--
  return true
}
