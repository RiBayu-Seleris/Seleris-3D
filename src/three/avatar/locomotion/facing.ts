import { shortestAngle } from '../../../lib/math'

const HEADING_DEAD_ZONE = 0.08
const FULL_TURN = Math.PI * 2
const BACKPEDAL_ENTER = 1.83
const BACKPEDAL_EXIT = 1.66

export type FacingMode = 'first' | 'third'

export interface StrideFacing {
  facing: number
  reverse: boolean
}

export function firstPersonStride(heading: number, cameraYaw: number, wasReverse: boolean, out: StrideFacing): StrideFacing {
  const offset = Math.abs(shortestAngle(cameraYaw, heading))
  out.reverse = offset > (wasReverse ? BACKPEDAL_EXIT : BACKPEDAL_ENTER)
  out.facing = wrapAngle(out.reverse ? heading + Math.PI : heading)
  return out
}

export function wrapAngle(angle: number): number {
  if (!Number.isFinite(angle)) return 0
  const wrapped = ((((angle + Math.PI) % FULL_TURN) + FULL_TURN) % FULL_TURN) - Math.PI
  return wrapped === -Math.PI ? Math.PI : wrapped
}

export function movementHeading(forward: number, strafe: number, cameraYaw: number): number | null {
  const sin = Math.sin(cameraYaw)
  const cos = Math.cos(cameraYaw)
  const x = sin * forward + cos * strafe
  const z = -cos * forward + sin * strafe
  if (Math.hypot(x, z) < HEADING_DEAD_ZONE) return null
  return Math.atan2(x, -z)
}

export function desiredFacing(mode: FacingMode, heading: number | null, cameraYaw: number, previous: number): number {
  if (heading !== null) return wrapAngle(heading)
  if (mode === 'first') return wrapAngle(cameraYaw)
  return wrapAngle(previous)
}

export function turnToward(current: number, target: number, rate: number, maxSpeed: number, delta: number): number {
  const difference = shortestAngle(current, target)
  const eased = difference * (1 - Math.exp(-rate * delta))
  const limit = maxSpeed * delta
  const step = Math.max(-limit, Math.min(limit, eased))
  return wrapAngle(current + step)
}
