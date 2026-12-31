import { Color, Vector3 } from 'three'
import type { DaylightTarget } from '../../lib/daylight'
import { MOON } from '../../lib/daylight'

export interface DaylightState {
  readonly zenith: Color
  readonly horizon: Color
  readonly ground: Color
  readonly fog: Color
  readonly lightColor: Color
  readonly hemiSky: Color
  readonly hemiGround: Color
  readonly direction: Vector3
  lightIntensity: number
  hemiIntensity: number
  environment: number
  directionVersion: number
  ready: boolean
}

export const daylight: DaylightState = {
  zenith: new Color('#86b2d8'),
  horizon: new Color('#e4ecf2'),
  ground: new Color('#e3e8ec'),
  fog: new Color('#e6edf2'),
  lightColor: new Color('#fff4e4'),
  hemiSky: new Color('#eef5ff'),
  hemiGround: new Color('#d2c9bd'),
  direction: new Vector3(0.43, 0.67, -0.6).normalize(),
  lightIntensity: 2.7,
  hemiIntensity: 0.3,
  environment: 0.62,
  directionVersion: 0,
  ready: false,
}

const MIN_SHADOW_ELEVATION = (6 * Math.PI) / 180

export function lightDirection(azimuth: number, elevation: number, out: Vector3): Vector3 {
  const clamped = Math.max(elevation, MIN_SHADOW_ELEVATION)
  const horizontal = Math.cos(clamped)
  return out.set(Math.sin(azimuth) * horizontal, Math.sin(clamped), -Math.cos(azimuth) * horizontal)
}

export function moonDirection(out: Vector3): Vector3 {
  return lightDirection(MOON.azimuth, MOON.elevation, out)
}

export function approach(target: DaylightTarget, amount: number): void {
  daylight.zenith.lerp(target.zenith, amount)
  daylight.horizon.lerp(target.horizon, amount)
  daylight.ground.lerp(target.ground, amount)
  daylight.fog.lerp(target.fog, amount)
  daylight.lightColor.lerp(target.lightColor, amount)
  daylight.hemiSky.lerp(target.hemiSky, amount)
  daylight.hemiGround.lerp(target.hemiGround, amount)
  daylight.lightIntensity += (target.lightIntensity - daylight.lightIntensity) * amount
  daylight.hemiIntensity += (target.hemiIntensity - daylight.hemiIntensity) * amount
  daylight.environment += (target.environment - daylight.environment) * amount
}
