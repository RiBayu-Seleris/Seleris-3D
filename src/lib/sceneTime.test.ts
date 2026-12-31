import { describe, expect, it } from 'vitest'
import { parseTimeSettings, timeAt } from './sceneTime'
import { localClock } from './solar'

const NOW = Date.UTC(2027, 0, 5, 3, 0)

describe('scene time', () => {
  it('follows the real clock by default', () => {
    const settings = parseTimeSettings('', NOW)
    expect(timeAt(settings, NOW + 60_000).getTime()).toBe(NOW + 60_000)
  })

  it('previews a fixed WIB time and runs it faster', () => {
    const settings = parseTimeSettings('?time=18:30&speed=60', NOW)
    expect(localClock(timeAt(settings, NOW))).toEqual({ hours: 18, minutes: 30 })
    expect(localClock(timeAt(settings, NOW + 60_000))).toEqual({ hours: 19, minutes: 30 })
  })

  it('ignores malformed values', () => {
    const settings = parseTimeSettings('?time=25:99&speed=-4', NOW)
    expect(timeAt(settings, NOW).getTime()).toBe(NOW)
    expect(settings.speed).toBe(1)
  })
})
