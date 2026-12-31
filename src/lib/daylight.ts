import { Color } from 'three'
import { smoothstep } from './math'
import type { SunAngles } from './solar'

export type DayPhase = 'day' | 'sunrise' | 'sunset' | 'twilight' | 'night'

interface Keyframe {
  readonly elevation: number
  readonly zenith: string
  readonly horizon: string
  readonly ground: string
  readonly fog: string
  readonly sun: string
  readonly sunIntensity: number
  readonly hemiSky: string
  readonly hemiGround: string
  readonly hemiIntensity: number
  readonly environment: number
}

const KEYFRAMES: readonly Keyframe[] = [
  { elevation: -18, zenith: '#070d18', horizon: '#16223a', ground: '#0d131c', fog: '#131c2c', sun: '#ff9a5a', sunIntensity: 0, hemiSky: '#c9b79c', hemiGround: '#3a3128', hemiIntensity: 0.42, environment: 0.22 },
  { elevation: -6, zenith: '#1b2f55', horizon: '#8a7f9a', ground: '#262b35', fog: '#5d6378', sun: '#ff9a5a', sunIntensity: 0, hemiSky: '#a9a3b8', hemiGround: '#4a4038', hemiIntensity: 0.38, environment: 0.32 },
  { elevation: 0, zenith: '#3f6497', horizon: '#f0a774', ground: '#a99a8c', fog: '#d9b59a', sun: '#ff9a5a', sunIntensity: 0.9, hemiSky: '#e6c8ae', hemiGround: '#b5a28f', hemiIntensity: 0.32, environment: 0.45 },
  { elevation: 8, zenith: '#6d9ccc', horizon: '#f3d2b0', ground: '#d5cdc3', fog: '#ecdccb', sun: '#ffc58f', sunIntensity: 2, hemiSky: '#f2e6d8', hemiGround: '#d2c9bd', hemiIntensity: 0.3, environment: 0.56 },
  { elevation: 25, zenith: '#86b2d8', horizon: '#e4ecf2', ground: '#e3e8ec', fog: '#e6edf2', sun: '#fff4e4', sunIntensity: 2.7, hemiSky: '#eef5ff', hemiGround: '#d2c9bd', hemiIntensity: 0.3, environment: 0.62 },
]

export const MOON = { azimuth: (220 * Math.PI) / 180, elevation: (38 * Math.PI) / 180, color: '#a9bde0', intensity: 0.32 } as const
export const LIGHT_SWITCH_ELEVATION = -3.5

export interface DaylightTarget {
  readonly phase: DayPhase
  readonly zenith: Color
  readonly horizon: Color
  readonly ground: Color
  readonly fog: Color
  readonly lightColor: Color
  readonly lightIntensity: number
  readonly lightIsMoon: boolean
  readonly hemiSky: Color
  readonly hemiGround: Color
  readonly hemiIntensity: number
  readonly environment: number
}

function bracket(elevation: number): [Keyframe, Keyframe, number] {
  if (elevation <= KEYFRAMES[0].elevation) return [KEYFRAMES[0], KEYFRAMES[0], 0]
  for (let index = 1; index < KEYFRAMES.length; index += 1) {
    const upper = KEYFRAMES[index]
    if (elevation <= upper.elevation) {
      const lower = KEYFRAMES[index - 1]
      return [lower, upper, (elevation - lower.elevation) / (upper.elevation - lower.elevation)]
    }
  }
  const last = KEYFRAMES[KEYFRAMES.length - 1]
  return [last, last, 0]
}

function mix(a: string, b: string, t: number): Color {
  return new Color(a).lerp(new Color(b), t)
}

export function dayPhase(elevationDegrees: number, rising: boolean): DayPhase {
  if (elevationDegrees >= 10) return 'day'
  if (elevationDegrees >= 0) return rising ? 'sunrise' : 'sunset'
  if (elevationDegrees >= -6) return 'twilight'
  return 'night'
}

export function daylightFor(sun: SunAngles): DaylightTarget {
  const elevation = (sun.elevation * 180) / Math.PI
  const [lower, upper, t] = bracket(elevation)
  const lerp = (a: number, b: number) => a + (b - a) * t
  const lightIsMoon = elevation < LIGHT_SWITCH_ELEVATION
  const sunFactor = smoothstep(LIGHT_SWITCH_ELEVATION, 4, elevation)
  const moonFactor = smoothstep(LIGHT_SWITCH_ELEVATION - 0.5, -10, elevation)
  return {
    phase: dayPhase(elevation, sun.rising),
    zenith: mix(lower.zenith, upper.zenith, t),
    horizon: mix(lower.horizon, upper.horizon, t),
    ground: mix(lower.ground, upper.ground, t),
    fog: mix(lower.fog, upper.fog, t),
    lightColor: lightIsMoon ? new Color(MOON.color) : mix(lower.sun, upper.sun, t),
    lightIntensity: lightIsMoon ? MOON.intensity * moonFactor : lerp(lower.sunIntensity, upper.sunIntensity) * sunFactor,
    lightIsMoon,
    hemiSky: mix(lower.hemiSky, upper.hemiSky, t),
    hemiGround: mix(lower.hemiGround, upper.hemiGround, t),
    hemiIntensity: lerp(lower.hemiIntensity, upper.hemiIntensity),
    environment: lerp(lower.environment, upper.environment),
  }
}
