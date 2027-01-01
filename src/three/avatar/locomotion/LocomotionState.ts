import { clamp, damp, shortestAngle } from '../../../lib/math'
import { sampleCurve, type ClipMeta, type TurnClip } from '../clipMeta'
import { wrapAngle, turnToward } from './facing'
import { createGaitMix, mixGait, type GaitMix } from './gaitMix'
import { START_PHASE, wrapPhase } from './stride'

export interface LocomotionInput {
  speed: number
  facing: number
  look: number
  travel: number | null
  turnInPlace: boolean
}

export type TurnSide = 'turnLeft' | 'turnRight'

export interface TurnState {
  side: TurnSide | null
  time: number
  weight: number
}

export const LOCOMOTION = {
  speedSmoothing: 9,
  movingFacingRate: 11,
  movingFacingMaxSpeed: 9,
  idleFacingRate: 5,
  idleFacingMaxSpeed: 2.4,
  turnThreshold: 0.75,
  idleAlign: 0.2,
  turnPlayback: 1.55,
  turnCompleteShare: 0.93,
  turnFade: 6,
  movingSpeed: 0.3,
  leanPerTurn: 0.035,
  leanLimit: 0.14,
  leanSmoothing: 6,
  twistLimit: 1.2,
  twistSmoothing: 7,
  reverseEnter: 1.75,
  reverseExit: 1.4,
  idleSettled: 0.999,
  turnSettled: 0.05,
} as const

function settledTime(turn: TurnClip): number {
  const total = turn.curve[turn.curve.length - 1]
  const index = turn.curve.findIndex((value) => Math.abs(value) >= Math.abs(total) * LOCOMOTION.turnCompleteShare)
  const share = index < 0 ? 1 : index / (turn.curve.length - 1)
  return turn.duration * share
}

export class LocomotionState {
  facing = 0
  speed = 0
  phase = START_PHASE
  lean = 0
  twist = 0
  reverse = false
  readonly mix: GaitMix = createGaitMix()
  readonly turn: TurnState = { side: null, time: 0, weight: 0 }
  private readonly meta: ClipMeta
  private readonly settle: Record<TurnSide, number>
  private turnFrom = 0
  private turnScale = 1
  private placed = false

  constructor(meta: ClipMeta) {
    this.meta = meta
    this.settle = { turnLeft: settledTime(meta.turnLeft), turnRight: settledTime(meta.turnRight) }
  }

  get standing(): boolean {
    return this.mix.idle >= LOCOMOTION.idleSettled && this.turn.weight < LOCOMOTION.turnSettled
  }

  place(facing: number): void {
    this.facing = wrapAngle(facing)
    this.speed = 0
    this.lean = 0
    this.twist = 0
    this.reverse = false
    this.phase = START_PHASE
    this.turn.side = null
    this.turn.weight = 0
    this.placed = true
  }

  update(delta: number, input: LocomotionInput): void {
    if (!this.placed) this.place(input.facing)
    const step = clamp(delta, 0, 0.1)
    if (step <= 0) return
    const previous = this.facing
    this.speed = damp(this.speed, Math.max(0, input.speed), LOCOMOTION.speedSmoothing, step)
    const moving = this.speed > LOCOMOTION.movingSpeed
    this.steer(input, moving, step)
    this.updateReverse(input, moving)
    const angularSpeed = shortestAngle(previous, this.facing) / step
    const leanGoal = clamp(angularSpeed * this.speed * LOCOMOTION.leanPerTurn, -LOCOMOTION.leanLimit, LOCOMOTION.leanLimit)
    this.lean = damp(this.lean, moving ? leanGoal : 0, LOCOMOTION.leanSmoothing, step)
    const twistGoal = clamp(shortestAngle(this.facing, input.look), -LOCOMOTION.twistLimit, LOCOMOTION.twistLimit)
    this.twist = damp(this.twist, twistGoal, LOCOMOTION.twistSmoothing, step)
    this.turn.weight = damp(this.turn.weight, this.turn.side ? 1 : 0, LOCOMOTION.turnFade, step)
    if (!this.turn.side && this.turn.weight < 0.01) this.turn.weight = 0
    mixGait(this.speed, this.meta.gaits, this.mix)
    this.advancePhase(step)
  }

  private steer(input: LocomotionInput, moving: boolean, step: number): void {
    const difference = shortestAngle(this.facing, input.facing)
    if (this.turn.side && moving) this.turn.side = null
    if (!this.turn.side && !moving && input.turnInPlace && Math.abs(difference) > LOCOMOTION.turnThreshold) this.beginTurn(difference)
    if (this.turn.side) this.advanceTurn(step)
    else if (moving) this.facing = turnToward(this.facing, input.facing, LOCOMOTION.movingFacingRate, LOCOMOTION.movingFacingMaxSpeed, step)
    else if (!input.turnInPlace || Math.abs(difference) <= LOCOMOTION.idleAlign) this.facing = turnToward(this.facing, input.facing, LOCOMOTION.idleFacingRate, LOCOMOTION.idleFacingMaxSpeed, step)
  }

  private updateReverse(input: LocomotionInput, moving: boolean): void {
    if (!moving || input.travel === null) return
    const limit = this.reverse ? LOCOMOTION.reverseExit : LOCOMOTION.reverseEnter
    const awayFromGoal = Math.abs(shortestAngle(input.facing, input.travel)) > limit
    const awayFromBody = Math.abs(shortestAngle(this.facing, input.travel)) > limit
    this.reverse = awayFromGoal && awayFromBody
  }

  private advancePhase(step: number): void {
    if (this.mix.idle >= LOCOMOTION.idleSettled) {
      this.phase = START_PHASE
      return
    }
    const direction = this.reverse ? -1 : 1
    this.phase = wrapPhase(this.phase + direction * this.mix.phaseRate * step)
  }

  private beginTurn(difference: number): void {
    const side: TurnSide = difference < 0 ? 'turnLeft' : 'turnRight'
    const clip = side === 'turnLeft' ? this.meta.turnLeft : this.meta.turnRight
    this.turn.side = side
    this.turn.time = 0
    this.turnFrom = this.facing
    this.turnScale = Math.abs(difference) / Math.abs(clip.angle)
  }

  private advanceTurn(step: number): void {
    const side = this.turn.side
    if (!side) return
    const clip = side === 'turnLeft' ? this.meta.turnLeft : this.meta.turnRight
    this.turn.time = Math.min(this.turn.time + step * LOCOMOTION.turnPlayback, clip.duration)
    this.facing = wrapAngle(this.turnFrom - sampleCurve(clip, this.turn.time) * this.turnScale)
    if (this.turn.time >= this.settle[side]) this.turn.side = null
  }
}
