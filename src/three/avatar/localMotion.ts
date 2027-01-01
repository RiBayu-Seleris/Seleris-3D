import { readWalkInput, type WalkAxes } from '../../state/walkInput'
import { desiredFacing, firstPersonStride, movementHeading, wrapAngle, type FacingMode, type StrideFacing } from './locomotion/facing'
import { LOCOMOTION } from './locomotion/LocomotionState'

export interface LocalMotion {
  facing: number
  look: number
  heading: number | null
  reverse: boolean
  ready: boolean
}

export const localMotion: LocalMotion = { facing: 0, look: 0, heading: null, reverse: false, ready: false }

const axes: WalkAxes = { forward: 0, strafe: 0, turn: 0, pitch: 0, sprint: false }
const stride: StrideFacing = { facing: 0, reverse: false }

export function trackLocalMotion(mode: FacingMode, cameraYaw: number, walking: boolean, speed: number): LocalMotion {
  readWalkInput(axes)
  const heading = walking ? movementHeading(axes.forward, axes.strafe, cameraYaw) : null
  const firstPerson = !walking || mode === 'first'
  const previous = localMotion.ready ? localMotion.facing : cameraYaw
  localMotion.heading = heading
  if (firstPerson && heading !== null) {
    firstPersonStride(heading, cameraYaw, localMotion.reverse, stride)
    localMotion.facing = stride.facing
    localMotion.reverse = stride.reverse
  } else if (firstPerson && walking && localMotion.ready && speed > LOCOMOTION.movingSpeed) {
    localMotion.facing = previous
  } else {
    localMotion.facing = desiredFacing(firstPerson ? 'first' : 'third', heading, cameraYaw, previous)
    localMotion.reverse = false
  }
  localMotion.look = firstPerson ? wrapAngle(cameraYaw) : localMotion.facing
  localMotion.ready = true
  return localMotion
}
