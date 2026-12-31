import { describe, expect, it } from 'vitest'
import { LIGHT_SWITCH_ELEVATION, MOON, dayPhase, daylightFor } from './daylight'

const RADIANS = Math.PI / 180

function at(elevation: number, rising = true) {
  return daylightFor({ elevation: elevation * RADIANS, azimuth: 0, rising })
}

describe('daylightFor', () => {
  it('keeps the V1 daytime look at high sun', () => {
    const noon = at(70)
    expect(noon.phase).toBe('day')
    expect(noon.lightIntensity).toBeCloseTo(2.7)
    expect(noon.lightColor.getHexString()).toBe('fff4e4')
    expect(noon.zenith.getHexString()).toBe('86b2d8')
    expect(noon.environment).toBeCloseTo(0.62)
  })

  it('switches from sun to moon only when both are dark', () => {
    const before = at(LIGHT_SWITCH_ELEVATION + 0.01)
    const after = at(LIGHT_SWITCH_ELEVATION - 0.01)
    expect(before.lightIsMoon).toBe(false)
    expect(after.lightIsMoon).toBe(true)
    expect(before.lightIntensity).toBeLessThan(0.01)
    expect(after.lightIntensity).toBeLessThan(0.01)
  })

  it('lights the night with the moon and warm ambient', () => {
    const night = at(-40)
    expect(night.phase).toBe('night')
    expect(night.lightIsMoon).toBe(true)
    expect(night.lightIntensity).toBeCloseTo(MOON.intensity)
    expect(night.hemiIntensity).toBeGreaterThan(0.35)
    expect(night.zenith.r).toBeLessThan(0.05)
  })

  it('changes smoothly with elevation', () => {
    for (let elevation = -20; elevation < 30; elevation += 0.5) {
      const a = at(elevation)
      const b = at(elevation + 0.5)
      expect(Math.abs(a.horizon.r - b.horizon.r)).toBeLessThan(0.08)
      expect(Math.abs(a.lightIntensity - b.lightIntensity)).toBeLessThan(0.2)
    }
  })

  it('names the phases', () => {
    expect(dayPhase(30, true)).toBe('day')
    expect(dayPhase(4, true)).toBe('sunrise')
    expect(dayPhase(4, false)).toBe('sunset')
    expect(dayPhase(-3, false)).toBe('twilight')
    expect(dayPhase(-12, false)).toBe('night')
  })
})
