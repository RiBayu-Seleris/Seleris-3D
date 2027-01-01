import { describe, expect, it } from 'vitest'
import { reframeIntent, stepBody } from './movement'

describe('reframeIntent', () => {
  it('moves the body exactly the same when the intent is sent relative to the look direction', () => {
    const body = { x: 1, z: -2, yaw: 0 }
    const inputs = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [1, 1],
      [0.4, -0.7],
      [-1, -1],
    ] as const
    for (const [forward, strafe] of inputs) {
      for (const cameraYaw of [0, 0.7, -2.4, 3.1]) {
        for (const look of [0, 1.2, -1.9, Math.PI]) {
          const direct = stepBody(body, { forward, strafe, yaw: cameraYaw, sprint: false }, 0.1)
          const turned = reframeIntent(forward, strafe, cameraYaw, look)
          const relayed = stepBody(body, { ...turned, yaw: look, sprint: false }, 0.1)
          expect(relayed.x).toBeCloseTo(direct.x, 9)
          expect(relayed.z).toBeCloseTo(direct.z, 9)
          expect(relayed.yaw).toBeCloseTo(stepBody(body, { forward: 0, strafe: 0, yaw: look, sprint: false }, 0.1).yaw, 9)
          expect(Math.hypot(turned.forward, turned.strafe)).toBeLessThanOrEqual(1 + 1e-9)
        }
      }
    }
  })

  it('leaves the intent unchanged when the look direction is the camera direction', () => {
    expect(reframeIntent(0.5, -0.25, 1.1, 1.1)).toEqual({ forward: 0.5, strafe: -0.25 })
  })
})
