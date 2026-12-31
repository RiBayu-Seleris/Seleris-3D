import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Vector3 } from 'three'
import { daylightFor, type DaylightTarget } from '../../lib/daylight'
import { SCENE_TIME_SPEED, sceneNow } from '../../lib/sceneTime'
import { localClock, sunAngles } from '../../lib/solar'
import { useSceneClock } from '../../state/sceneClock'
import { approach, daylight, lightDirection, moonDirection } from './daylightState'

const SAMPLE_SECONDS = 1
const DIRECTION_STEP_SECONDS = SCENE_TIME_SPEED > 1 ? 1 : 60
const DIRECTION_THRESHOLD = Math.cos((0.2 * Math.PI) / 180)
const BLEND_RATE = 1.2

export function DaylightDriver() {
  const target = useRef<DaylightTarget | null>(null)
  const sampleClock = useRef(SAMPLE_SECONDS)
  const directionClock = useRef(DIRECTION_STEP_SECONDS)
  const nextDirection = useRef(new Vector3())

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    sampleClock.current += delta
    directionClock.current += delta
    if (sampleClock.current >= SAMPLE_SECONDS || !target.current) {
      sampleClock.current = 0
      const now = sceneNow()
      const sun = sunAngles(now)
      target.current = daylightFor(sun)
      const clock = localClock(now)
      useSceneClock.getState().publish(clock.hours, clock.minutes, target.current.phase)
      if (directionClock.current >= DIRECTION_STEP_SECONDS || !daylight.ready) {
        directionClock.current = 0
        const next = target.current.lightIsMoon ? moonDirection(nextDirection.current) : lightDirection(sun.azimuth, sun.elevation, nextDirection.current)
        if (!daylight.ready || next.dot(daylight.direction) < DIRECTION_THRESHOLD) {
          daylight.direction.copy(next)
          daylight.directionVersion += 1
        }
      }
    }
    approach(target.current, daylight.ready ? 1 - Math.exp(-BLEND_RATE * delta) : 1)
    daylight.ready = true
    state.scene.environmentIntensity = daylight.environment
  }, -1)

  return null
}
