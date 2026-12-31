import { describe, expect, it } from 'vitest'
import { atLocalTime, localClock, sunAngles } from './solar'

const DEGREES = 180 / Math.PI
const equinox = new Date(Date.UTC(2027, 2, 20, 0, 0))

function elevationAt(hours: number, minutes = 0, base = equinox): number {
  return sunAngles(atLocalTime(base, hours, minutes)).elevation * DEGREES
}

describe('sunAngles for Jakarta', () => {
  it('rises around six and sets around six in the evening (WIB)', () => {
    expect(elevationAt(5, 30)).toBeLessThan(0)
    expect(elevationAt(6, 30)).toBeGreaterThan(0)
    expect(elevationAt(17, 45)).toBeGreaterThan(0)
    expect(elevationAt(18, 30)).toBeLessThan(0)
  })

  it('stands almost overhead around local solar noon', () => {
    const highest = Math.max(...Array.from({ length: 24 }, (_, index) => elevationAt(11, index * 5)))
    expect(highest).toBeGreaterThan(80)
  })

  it('is deep below the horizon at midnight', () => {
    expect(elevationAt(0)).toBeLessThan(-60)
  })

  it('rises in the east and sets in the west', () => {
    const morning = sunAngles(atLocalTime(equinox, 7, 0))
    const evening = sunAngles(atLocalTime(equinox, 17, 0))
    expect(morning.rising).toBe(true)
    expect(evening.rising).toBe(false)
    expect(Math.abs(morning.azimuth * DEGREES - 90)).toBeLessThan(15)
    expect(Math.abs(evening.azimuth * DEGREES - 270)).toBeLessThan(15)
  })
})

describe('local clock', () => {
  it('converts to and from WIB', () => {
    const date = atLocalTime(equinox, 19, 45)
    expect(localClock(date)).toEqual({ hours: 19, minutes: 45 })
    expect(date.getUTCHours()).toBe(12)
  })
})
