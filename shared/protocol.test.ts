import { describe, expect, it } from 'vitest'
import { DEFAULT_MOVE_LIMITS, maxTravel, stepBody, wrapAngle } from './movement.ts'
import { parseClientMessage } from './protocol.ts'

describe('parseClientMessage', () => {
  it('accepts a well-formed move', () => {
    const message = { type: 'move', seq: 3, intent: { forward: 1, strafe: 0, yaw: 0.5, sprint: false } }
    expect(parseClientMessage(message)).toEqual(message)
  })

  it('rejects client-supplied time, out-of-range axes and junk', () => {
    expect(parseClientMessage({ type: 'move', seq: 1, intent: { forward: 5, strafe: 0, yaw: 0, sprint: false } })).toBeNull()
    expect(parseClientMessage({ type: 'move', seq: -1, intent: { forward: 0, strafe: 0, yaw: 0, sprint: false } })).toBeNull()
    expect(parseClientMessage({ type: 'move', seq: 1, intent: { forward: Number.NaN, strafe: 0, yaw: 0, sprint: false } })).toBeNull()
    expect(parseClientMessage({ type: 'travel', portalId: '../etc' })).toBeNull()
    expect(parseClientMessage({ type: 'admin' })).toBeNull()
    expect(parseClientMessage({ type: 'warp', anchorId: 'Atrium Arrival' })).toBeNull()
    expect(parseClientMessage({ type: 'warp', anchorId: 'atrium-arrival' })).toEqual({ type: 'warp', anchorId: 'atrium-arrival' })
    expect(parseClientMessage('move')).toBeNull()
  })

  it('accepts an optional finite facing and rejects a forged one', () => {
    const facing = { type: 'move', seq: 4, intent: { forward: 0, strafe: 1, yaw: 0.2, sprint: false, facing: -1.4 } }
    expect(parseClientMessage(facing)).toEqual(facing)
    expect(parseClientMessage({ type: 'move', seq: 4, intent: { forward: 0, strafe: 0, yaw: 0, sprint: false, facing: 'left' } })).toBeNull()
    expect(parseClientMessage({ type: 'move', seq: 4, intent: { forward: 0, strafe: 0, yaw: 0, sprint: false, facing: Number.POSITIVE_INFINITY } })).toBeNull()
    expect(parseClientMessage({ type: 'move', seq: 4, intent: { forward: 0, strafe: 0, yaw: 0, sprint: false, facing: 900 } })).toBeNull()
  })

  it('drops unknown fields from accepted messages', () => {
    const parsed = parseClientMessage({ type: 'move', seq: 1, dt: 99, intent: { forward: 0, strafe: 0, yaw: 0, sprint: true, x: 9 } })
    expect(parsed).toEqual({ type: 'move', seq: 1, intent: { forward: 0, strafe: 0, yaw: 0, sprint: true } })
  })
})

describe('stepBody', () => {
  const start = { x: 0, z: 0, yaw: 0 }

  it('moves forward along -z at walking speed', () => {
    const next = stepBody(start, { forward: 1, strafe: 0, yaw: 0, sprint: false }, 0.1)
    expect(next.x).toBeCloseTo(0)
    expect(next.z).toBeCloseTo(-DEFAULT_MOVE_LIMITS.walkSpeed * 0.1)
  })

  it('matches the client camera convention when turned', () => {
    const quarter = stepBody(start, { forward: 1, strafe: 0, yaw: Math.PI / 2, sprint: false }, 0.1)
    expect(quarter.x).toBeCloseTo(DEFAULT_MOVE_LIMITS.walkSpeed * 0.1)
    expect(quarter.z).toBeCloseTo(0)
    const right = stepBody(start, { forward: 0, strafe: 1, yaw: 0, sprint: false }, 0.1)
    expect(right.x).toBeCloseTo(DEFAULT_MOVE_LIMITS.walkSpeed * 0.1)
  })

  it('caps a stalled or forged step at the maximum step time', () => {
    const next = stepBody(start, { forward: 1, strafe: 1, yaw: 0, sprint: true }, 30)
    expect(Math.hypot(next.x, next.z)).toBeLessThanOrEqual(maxTravel(30) + 1e-9)
  })

  it('normalises diagonal input', () => {
    const next = stepBody(start, { forward: 1, strafe: 1, yaw: 0, sprint: false }, 0.1)
    expect(Math.hypot(next.x, next.z)).toBeCloseTo(DEFAULT_MOVE_LIMITS.walkSpeed * 0.1)
  })

  it('applies the walk constraint', () => {
    const next = stepBody(start, { forward: 1, strafe: 0, yaw: 0, sprint: false }, 0.1, DEFAULT_MOVE_LIMITS, (fx, fz) => [fx, fz])
    expect(next).toEqual({ x: 0, z: 0, yaw: 0 })
  })

  it('wraps angles into (-pi, pi]', () => {
    expect(wrapAngle(Math.PI * 3)).toBeCloseTo(Math.PI)
    expect(wrapAngle(-Math.PI / 2 - Math.PI * 4)).toBeCloseTo(-Math.PI / 2)
    expect(wrapAngle(Number.POSITIVE_INFINITY)).toBe(0)
  })
})
