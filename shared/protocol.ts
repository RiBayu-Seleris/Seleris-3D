import type { MoveIntent } from './movement.ts'
import type { PublicWorld } from './world/types.ts'

export const PROTOCOL_VERSION = 1

export type ClientMessage =
  | { readonly type: 'move'; readonly seq: number; readonly intent: MoveIntent }
  | { readonly type: 'travel'; readonly portalId: string }
  | { readonly type: 'warp'; readonly anchorId: string }
  | { readonly type: 'seat'; readonly seatId: string | null }
  | { readonly type: 'invite'; readonly targetId: string; readonly zoneId: string }
  | { readonly type: 'ping'; readonly sentAt: number }

export type RejectReason = 'protocol' | 'auth' | 'capacity' | 'rate' | 'invalid'

export type ServerMessage =
  | {
      readonly type: 'welcome'
      readonly protocolVersion: number
      readonly sessionId: string
      readonly instanceId: string
      readonly world: PublicWorld
    }
  | { readonly type: 'rejected'; readonly reason: RejectReason; readonly retryAfterMs?: number }
  | { readonly type: 'redirect'; readonly instanceId: string; readonly reason: 'capacity' | 'travel' | 'drain' }
  | { readonly type: 'ack'; readonly seq: number; readonly x: number; readonly z: number; readonly yaw: number }
  | { readonly type: 'pong'; readonly sentAt: number; readonly serverAt: number }

const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/
const MAX_SEQ = 2 ** 31 - 1

type Shape = Record<string, unknown>

function isShape(value: unknown): value is Shape {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && ID_PATTERN.test(value)
}

function unit(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= -1 && value <= 1 ? value : null
}

function parseIntent(value: unknown): MoveIntent | null {
  if (!isShape(value)) return null
  const forward = unit(value.forward)
  const strafe = unit(value.strafe)
  const yaw = value.yaw
  if (forward === null || strafe === null || typeof yaw !== 'number' || !Number.isFinite(yaw) || Math.abs(yaw) > 64) return null
  if (typeof value.sprint !== 'boolean') return null
  const facing = value.facing
  if (facing === undefined) return { forward, strafe, yaw, sprint: value.sprint }
  if (typeof facing !== 'number' || !Number.isFinite(facing) || Math.abs(facing) > 64) return null
  return { forward, strafe, yaw, sprint: value.sprint, facing }
}

export function parseClientMessage(raw: unknown): ClientMessage | null {
  if (!isShape(raw)) return null
  switch (raw.type) {
    case 'move': {
      const intent = parseIntent(raw.intent)
      if (!intent || !Number.isInteger(raw.seq) || (raw.seq as number) < 0 || (raw.seq as number) > MAX_SEQ) return null
      return { type: 'move', seq: raw.seq as number, intent }
    }
    case 'warp':
      return isId(raw.anchorId) ? { type: 'warp', anchorId: raw.anchorId } : null
    case 'travel':
      return isId(raw.portalId) ? { type: 'travel', portalId: raw.portalId } : null
    case 'seat':
      return raw.seatId === null || isId(raw.seatId) ? { type: 'seat', seatId: raw.seatId } : null
    case 'invite':
      return isId(raw.targetId) && isId(raw.zoneId) ? { type: 'invite', targetId: raw.targetId, zoneId: raw.zoneId } : null
    case 'ping':
      return typeof raw.sentAt === 'number' && Number.isFinite(raw.sentAt) ? { type: 'ping', sentAt: raw.sentAt } : null
    default:
      return null
  }
}

export function isCompatibleProtocol(version: unknown): boolean {
  return version === PROTOCOL_VERSION
}
