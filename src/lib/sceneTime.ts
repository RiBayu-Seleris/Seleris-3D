import { atLocalTime } from './solar'

const MAX_SPEED = 3600

interface TimeSettings {
  readonly start: number
  readonly origin: number
  readonly speed: number
}

export function parseTimeSettings(search: string, now: number): TimeSettings {
  const params = new URLSearchParams(search)
  const match = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/.exec(params.get('time') ?? '')
  const rawSpeed = Number(params.get('speed') ?? '1')
  const speed = Number.isFinite(rawSpeed) && rawSpeed > 0 ? Math.min(rawSpeed, MAX_SPEED) : 1
  const origin = match ? atLocalTime(new Date(now), Number(match[1]), Number(match[2])).getTime() : now
  return { start: now, origin, speed }
}

function readSettings(): TimeSettings {
  try {
    return parseTimeSettings(window.location.search, Date.now())
  } catch {
    return { start: Date.now(), origin: Date.now(), speed: 1 }
  }
}

const settings = readSettings()

export function timeAt(settingsValue: TimeSettings, now: number): Date {
  return new Date(settingsValue.origin + (now - settingsValue.start) * settingsValue.speed)
}

export function sceneNow(): Date {
  return timeAt(settings, Date.now())
}

export const SCENE_TIME_SPEED = settings.speed
