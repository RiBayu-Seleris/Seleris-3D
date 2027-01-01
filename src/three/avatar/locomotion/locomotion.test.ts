import { describe, expect, it } from 'vitest'
import { shortestAngle } from '../../../lib/math'
import type { ClipMeta, GaitClip } from '../clipMeta'
import { desiredFacing, firstPersonStride, movementHeading, turnToward, wrapAngle, type StrideFacing } from './facing'
import { createGaitMix, mixGait, STRETCH_UP } from './gaitMix'
import { LOCOMOTION, LocomotionState, type LocomotionInput } from './LocomotionState'
import { START_PHASE } from './stride'

const GAITS: GaitClip[] = [
  { name: 'walk', speed: 1.45, cycle: 1.07 },
  { name: 'walkFast', speed: 1.96, cycle: 0.9 },
  { name: 'run', speed: 2.95, cycle: 0.77 },
  { name: 'sprint', speed: 5.6, cycle: 0.6 },
]

function curve(angle: number): number[] {
  return Array.from({ length: 61 }, (_, index) => angle * Math.min(1, (index / 60) * 1.15))
}

const META: ClipMeta = {
  legLength: 0.8,
  gaits: GAITS,
  turnLeft: { angle: Math.PI / 2, duration: 2, curve: curve(Math.PI / 2) },
  turnRight: { angle: -Math.PI / 2, duration: 2, curve: curve(-Math.PI / 2) },
}

function total(mix: ReturnType<typeof createGaitMix>): number {
  return mix.idle + Object.values(mix.weights).reduce((sum, value) => sum + value, 0)
}

describe('movementHeading', () => {
  it('maps W, S, A, D to camera-relative headings', () => {
    expect(movementHeading(1, 0, 0)).toBeCloseTo(0)
    expect(Math.abs(movementHeading(-1, 0, 0) ?? 0)).toBeCloseTo(Math.PI)
    expect(movementHeading(0, -1, 0)).toBeCloseTo(-Math.PI / 2)
    expect(movementHeading(0, 1, 0)).toBeCloseTo(Math.PI / 2)
    expect(movementHeading(1, 1, 0)).toBeCloseTo(Math.PI / 4)
  })

  it('follows the camera yaw and ignores tiny stick noise', () => {
    expect(movementHeading(1, 0, 1.2)).toBeCloseTo(1.2)
    expect(movementHeading(0, 1, 1.2)).toBeCloseTo(1.2 + Math.PI / 2)
    expect(movementHeading(0.02, 0.03, 0)).toBeNull()
  })
})

describe('desiredFacing', () => {
  it('faces the movement heading in both views', () => {
    expect(desiredFacing('third', 2, 0.3, 1)).toBeCloseTo(2)
    expect(desiredFacing('first', 2, 0.3, 1)).toBeCloseTo(2)
  })

  it('keeps facing in third person and follows the camera in first person when idle', () => {
    expect(desiredFacing('third', null, 0.3, 1)).toBeCloseTo(1)
    expect(desiredFacing('first', null, 0.3, 1)).toBeCloseTo(0.3)
  })
})

describe('turnToward', () => {
  it('turns the short way, never faster than the limit, without overshoot', () => {
    let facing = 3
    for (let frame = 0; frame < 120; frame += 1) {
      const next = turnToward(facing, -3, 11, 9, 1 / 60)
      expect(Math.abs(shortestAngle(facing, next))).toBeLessThanOrEqual(9 / 60 + 1e-9)
      expect(shortestAngle(facing, next)).toBeGreaterThanOrEqual(0)
      facing = next
    }
    expect(Math.abs(shortestAngle(facing, -3))).toBeLessThan(0.01)
    expect(wrapAngle(Math.PI * 3)).toBeCloseTo(Math.PI)
  })
})

describe('mixGait', () => {
  it('stands still at zero speed', () => {
    const mix = mixGait(0, GAITS, createGaitMix())
    expect(mix.idle).toBe(1)
    expect(mix.phaseRate).toBe(0)
  })

  it('always sums to one and keeps stride speed matched to ground speed', () => {
    const mix = createGaitMix()
    for (let speed = 0.05; speed <= 6.5; speed += 0.05) {
      mixGait(speed, GAITS, mix)
      expect(total(mix)).toBeCloseTo(1, 6)
      expect(mix.phaseRate).toBeGreaterThan(0)
    }
  })

  it('moves the blended feet exactly as fast as the ground, idle blend included', () => {
    const mix = createGaitMix()
    for (let speed = 0.05; speed <= 6.5; speed += 0.05) {
      mixGait(speed, GAITS, mix)
      const footSpeed = GAITS.reduce((sum, gait) => sum + mix.weights[gait.name] * mix.phaseRate * gait.speed * gait.cycle, 0)
      expect(footSpeed).toBeCloseTo(speed, 6)
    }
  })

  it('plays one clip at its natural cadence inside its stretch band', () => {
    const mix = mixGait(2, GAITS, createGaitMix())
    expect(mix.weights.walkFast).toBe(1)
    expect(mix.phaseRate * GAITS[1].speed * GAITS[1].cycle).toBeCloseTo(2)
    expect(GAITS[1].speed * (1 + STRETCH_UP)).toBeGreaterThan(2)
  })

  it('blends run and sprint for the sprint key speed with no idle', () => {
    const mix = mixGait(4.6, GAITS, createGaitMix())
    expect(mix.weights.run).toBeGreaterThan(0)
    expect(mix.weights.sprint).toBeGreaterThan(0)
    expect(mix.idle).toBe(0)
  })

  it('changes weights continuously as speed rises', () => {
    const mix = createGaitMix()
    let previous = { ...mixGait(0.04, GAITS, mix).weights, idle: mix.idle }
    for (let speed = 0.05; speed <= 6; speed += 0.01) {
      mixGait(speed, GAITS, mix)
      const current = { ...mix.weights, idle: mix.idle }
      for (const key of Object.keys(current) as (keyof typeof current)[]) {
        expect(Math.abs(current[key] - previous[key])).toBeLessThan(0.08)
      }
      previous = current
    }
  })
})

function run(state: LocomotionState, seconds: number, speed: number, facing: number, turnInPlace: boolean, track?: (state: LocomotionState) => void) {
  drive(state, seconds, { speed, facing, look: facing, travel: null, turnInPlace }, track)
}

function drive(state: LocomotionState, seconds: number, input: LocomotionInput, track?: (state: LocomotionState) => void) {
  for (let frame = 0; frame < Math.round(seconds * 60); frame += 1) {
    state.update(1 / 60, input)
    track?.(state)
  }
}

describe('LocomotionState', () => {
  it('turns in place with the turn clip when idle and far off target', () => {
    const state = new LocomotionState(META)
    state.place(0)
    let turned = false
    run(state, 0.1, 0, 1.4, true, (current) => {
      if (current.turn.side === 'turnRight') turned = true
    })
    expect(turned).toBe(true)
    run(state, 3, 0, 1.4, true)
    expect(state.turn.side).toBeNull()
    expect(Math.abs(shortestAngle(state.facing, 1.4))).toBeLessThan(0.05)
  })

  it('does not start a turn for small differences or when turning in place is off', () => {
    const state = new LocomotionState(META)
    state.place(0)
    run(state, 0.5, 0, LOCOMOTION.turnThreshold * 0.8, true)
    expect(state.turn.side).toBeNull()
    state.place(0)
    run(state, 0.5, 0, 2, false)
    expect(state.turn.side).toBeNull()
  })

  it('reverses smoothly when walking back (S) with no snap', () => {
    const state = new LocomotionState(META)
    state.place(0)
    let largest = 0
    let previous = state.facing
    run(state, 0.6, 2, Math.PI, false, (current) => {
      largest = Math.max(largest, Math.abs(shortestAngle(previous, current.facing)))
      previous = current.facing
    })
    expect(largest).toBeLessThanOrEqual(LOCOMOTION.movingFacingMaxSpeed / 60 + 1e-6)
    expect(Math.abs(shortestAngle(state.facing, Math.PI))).toBeLessThan(0.1)
  })

  it('cancels a turn as soon as the avatar starts moving', () => {
    const state = new LocomotionState(META)
    state.place(0)
    run(state, 0.2, 0, -1.5, true)
    expect(state.turn.side).toBe('turnLeft')
    run(state, 0.5, 2, -1.5, true)
    expect(state.turn.side).toBeNull()
  })

  it('leans into a turn while moving and stands upright when idle', () => {
    const state = new LocomotionState(META)
    state.place(0)
    run(state, 1, 4.6, 0, false)
    run(state, 0.12, 4.6, 1.2, false)
    expect(state.lean).toBeGreaterThan(0)
    run(state, 2, 0, state.facing, false)
    expect(Math.abs(state.lean)).toBeLessThan(0.01)
  })
})

describe('firstPersonStride', () => {
  const stride = (): StrideFacing => ({ facing: 0, reverse: false })

  it('keeps the body on the view for S, faces the move for W and for A or D', () => {
    const ahead = firstPersonStride(0.4, 0.4, false, stride())
    expect(ahead.reverse).toBe(false)
    expect(ahead.facing).toBeCloseTo(0.4, 9)
    const back = firstPersonStride(0.4 + Math.PI, 0.4, false, stride())
    expect(back.reverse).toBe(true)
    expect(Math.abs(shortestAngle(back.facing, 0.4))).toBeLessThan(1e-9)
    const side = firstPersonStride(0.4 + Math.PI / 2, 0.4, false, stride())
    expect(side.reverse).toBe(false)
    expect(Math.abs(shortestAngle(side.facing, 0.4 + Math.PI / 2))).toBeLessThan(1e-9)
  })

  it('holds its choice near the boundary instead of flickering', () => {
    const near = (100 * Math.PI) / 180
    expect(firstPersonStride(near, 0, false, stride()).reverse).toBe(false)
    expect(firstPersonStride(near, 0, true, stride()).reverse).toBe(true)
  })
})

describe('LocomotionState stride, aim and start', () => {
  it('walks backward in first person without turning the body around', () => {
    const state = new LocomotionState(META)
    state.place(0)
    const phases: number[] = []
    drive(state, 1, { speed: 2, facing: 0, look: 0, travel: Math.PI, turnInPlace: true }, (current) => phases.push(current.phase))
    expect(state.reverse).toBe(true)
    expect(Math.abs(state.facing)).toBeLessThan(1e-6)
    const late = phases.slice(-20)
    const steps = late.slice(1).map((value, index) => shortestAngle(late[index] * Math.PI * 2, value * Math.PI * 2))
    expect(steps.every((value) => value < 0)).toBe(true)
  })

  it('never plays the stride backward while turning around in third person', () => {
    const state = new LocomotionState(META)
    state.place(0)
    drive(state, 1, { speed: 2, facing: 0, look: 0, travel: 0, turnInPlace: true })
    let reversed = false
    drive(state, 0.15, { speed: 0.4, facing: Math.PI, look: Math.PI, travel: 0, turnInPlace: true }, (current) => {
      reversed ||= current.reverse
    })
    drive(state, 1, { speed: 2, facing: Math.PI, look: Math.PI, travel: Math.PI, turnInPlace: true }, (current) => {
      reversed ||= current.reverse
    })
    expect(reversed).toBe(false)
    expect(Math.abs(shortestAngle(state.facing, Math.PI))).toBeLessThan(0.05)
  })

  it('aims the upper body at the view before the feet need to turn, within its limit', () => {
    const state = new LocomotionState(META)
    state.place(0)
    drive(state, 1, { speed: 0, facing: 0.5, look: 0.5, travel: null, turnInPlace: true })
    expect(state.turn.side).toBeNull()
    expect(state.facing).toBe(0)
    expect(state.twist).toBeCloseTo(0.5, 2)
    const wide = new LocomotionState(META)
    wide.place(0)
    drive(wide, 1, { speed: 2, facing: 0, look: 2.5, travel: 0, turnInPlace: true })
    expect(wide.twist).toBeCloseTo(LOCOMOTION.twistLimit, 2)
  })

  it('starts every walk from the feet-together pose', () => {
    const state = new LocomotionState(META)
    state.place(0)
    expect(state.phase).toBe(START_PHASE)
    run(state, 1.3, 2, 0, false)
    run(state, 2, 0, 0, false)
    expect(state.mix.idle).toBe(1)
    expect(state.phase).toBe(START_PHASE)
  })
})
