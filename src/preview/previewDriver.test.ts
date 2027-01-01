import { describe, expect, it } from 'vitest'
import { shortestAngle } from '../lib/math'
import { PreviewDriver } from './previewDriver'

function advance(driver: PreviewDriver, seconds: number, cameraYaw = 0) {
  for (let frame = 0; frame < Math.round(seconds * 60); frame += 1) driver.update(1 / 60, cameraYaw)
}

describe('PreviewDriver in first person', () => {
  it('walks backward facing the view, strafes facing the move, and turns back only after slowing down', () => {
    const driver = new PreviewDriver()
    driver.toggleMode()
    const view = driver.look
    driver.keys.forward = -1
    advance(driver, 1)
    expect(driver.backpedaling).toBe(true)
    expect(Math.abs(shortestAngle(driver.facing, view))).toBeLessThan(1e-6)
    driver.keys.forward = 0
    driver.keys.strafe = 1
    advance(driver, 1)
    expect(driver.strafing).toBe(true)
    const strafeFacing = driver.facing
    expect(Math.abs(shortestAngle(view, strafeFacing))).toBeCloseTo(Math.PI / 2, 1)
    driver.keys.strafe = 0
    advance(driver, 0.1)
    expect(driver.speed).toBeGreaterThan(0.3)
    expect(driver.facing).toBe(strafeFacing)
    advance(driver, 1)
    expect(driver.facing).toBe(view)
  })
})
