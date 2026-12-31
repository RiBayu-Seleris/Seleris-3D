export const HQ_LOCATION = { latitude: -6.2, longitude: 106.8, utcOffsetHours: 7 } as const

export interface SunAngles {
  readonly elevation: number
  readonly azimuth: number
  readonly rising: boolean
}

const RADIANS = Math.PI / 180
const DAY_MS = 86_400_000

function dayOfYear(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  return Math.floor((date.getTime() - start) / DAY_MS)
}

function equationOfTimeMinutes(day: number): number {
  const b = (2 * Math.PI * (day - 81)) / 364
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)
}

export function sunAngles(date: Date, location = HQ_LOCATION): SunAngles {
  const day = dayOfYear(date)
  const declination = 23.44 * RADIANS * Math.sin((2 * Math.PI * (284 + day)) / 365)
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600
  const solarHours = utcHours + location.longitude / 15 + equationOfTimeMinutes(day) / 60
  const hourAngle = 15 * RADIANS * (solarHours - 12)
  const latitude = location.latitude * RADIANS
  const sinElevation =
    Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle)
  const elevation = Math.asin(Math.max(-1, Math.min(1, sinElevation)))
  const azimuth =
    Math.atan2(Math.sin(hourAngle), Math.cos(hourAngle) * Math.sin(latitude) - Math.tan(declination) * Math.cos(latitude)) +
    Math.PI
  const wrapped = (azimuth + 2 * Math.PI) % (2 * Math.PI)
  return { elevation, azimuth: wrapped, rising: Math.sin(hourAngle) < 0 }
}

export function localClock(date: Date, location = HQ_LOCATION): { hours: number; minutes: number } {
  const shifted = new Date(date.getTime() + location.utcOffsetHours * 3_600_000)
  return { hours: shifted.getUTCHours(), minutes: shifted.getUTCMinutes() }
}

export function atLocalTime(base: Date, hours: number, minutes: number, location = HQ_LOCATION): Date {
  const shifted = new Date(base.getTime() + location.utcOffsetHours * 3_600_000)
  const utc = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate(), hours, minutes)
  return new Date(utc - location.utcOffsetHours * 3_600_000)
}
