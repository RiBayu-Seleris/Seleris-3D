import { AnimationMixer, Group, LoopOnce, LoopRepeat, type AnimationAction, type AnimationClip, type Object3D } from 'three'
import { GAIT_NAMES, type ClipMeta, type GaitName } from './clipMeta'
import { LocomotionState, type LocomotionInput, type TurnSide } from './locomotion/LocomotionState'
import { FootLock } from './FootLock'
import { UpperBodyTwist } from './UpperBodyTwist'

type Actions = Record<GaitName | 'idle' | TurnSide, AnimationAction>

const ACTION_NAMES = ['idle', ...GAIT_NAMES, 'turnLeft', 'turnRight'] as const

function findClip(clips: readonly AnimationClip[], name: string): AnimationClip {
  const clip = clips.find((entry) => entry.name === name)
  if (!clip) throw new Error(`Avatar clip missing: ${name}`)
  return clip
}

export class HumanRig {
  readonly root = new Group()
  readonly state: LocomotionState
  private readonly lean = new Group()
  private readonly mixer: AnimationMixer
  private readonly actions: Actions
  private readonly meta: ClipMeta
  private readonly twist: UpperBodyTwist
  readonly feet: FootLock

  constructor(model: Object3D, clips: readonly AnimationClip[], meta: ClipMeta) {
    this.meta = meta
    this.state = new LocomotionState(meta)
    model.rotation.y = Math.PI
    this.lean.add(model)
    this.root.add(this.lean)
    model.traverse((object) => {
      object.frustumCulled = false
    })
    this.twist = new UpperBodyTwist(model)
    this.feet = new FootLock(model, this.root)
    this.mixer = new AnimationMixer(model)
    const entries = ACTION_NAMES.map((name) => {
      const action = this.mixer.clipAction(findClip(clips, name))
      action.setLoop(name === 'turnLeft' || name === 'turnRight' ? LoopOnce : LoopRepeat, Infinity)
      action.clampWhenFinished = true
      action.timeScale = name === 'idle' ? 1 : 0
      action.setEffectiveWeight(name === 'idle' ? 1 : 0)
      return [name, action] as const
    })
    this.actions = Object.fromEntries(entries) as Actions
    this.start()
  }

  start(): void {
    for (const action of Object.values(this.actions)) action.play()
  }

  stop(): void {
    this.mixer.stopAllAction()
  }

  place(facing: number): void {
    this.state.place(facing)
    this.feet.reset()
    this.root.rotation.y = -this.state.facing
  }

  update(delta: number, input: LocomotionInput, animate = true): void {
    const state = this.state
    state.update(delta, input)
    this.root.rotation.y = -state.facing
    this.lean.rotation.z = -state.lean
    if (!animate) return
    const actions = this.actions
    const turn = state.turn
    const share = 1 - turn.weight
    actions.idle.setEffectiveWeight(state.mix.idle * share)
    for (const gait of this.meta.gaits) {
      const action = actions[gait.name]
      action.setEffectiveWeight(state.mix.weights[gait.name] * share)
      action.time = state.phase * gait.cycle
    }
    const active = turn.side
    for (const side of ['turnLeft', 'turnRight'] as const) {
      const action = actions[side]
      const weight = active === side || (!active && action.getEffectiveWeight() > 0) ? turn.weight : 0
      action.setEffectiveWeight(weight)
      if (active === side) action.time = turn.time
    }
    this.twist.reset()
    this.mixer.update(delta)
    this.twist.apply(state.twist)
    this.feet.update(delta, state.speed, state.standing)
  }
}
