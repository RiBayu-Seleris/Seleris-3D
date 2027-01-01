import { DEFAULT_MOVE_LIMITS } from '../../shared/movement'
import { damp, shortestAngle } from '../lib/math'
import { firstPersonStride, movementHeading, wrapAngle, type FacingMode, type StrideFacing } from '../three/avatar/locomotion/facing'
import { LOCOMOTION } from '../three/avatar/locomotion/LocomotionState'

export interface PreviewKeys {
  forward: number
  strafe: number
  sprint: boolean
}

interface DemoStep {
  readonly seconds: number
  readonly forward: number
  readonly strafe: number
  readonly sprint: boolean
  readonly turn: number
  readonly mode: FacingMode
}

interface StepOptions {
  readonly sprint?: boolean
  readonly turn?: number
  readonly mode?: FacingMode
}

const step = (seconds: number, forward: number, strafe: number, options: StepOptions = {}): DemoStep => ({
  seconds,
  forward,
  strafe,
  sprint: options.sprint ?? false,
  turn: options.turn ?? 0,
  mode: options.mode ?? 'third',
})

const FIRST: StepOptions = { mode: 'first' }

const DEMO: readonly DemoStep[] = [
  step(1.6, 0, 0),
  step(3.2, 1, 0),
  step(2.6, 1, 0, { sprint: true }),
  step(1.6, 0, 0),
  step(2.8, -1, 0),
  step(1.6, 0, 1),
  step(1.6, 0, -1),
  step(2, 1, 1),
  step(1.8, 0, 0),
  step(2.2, 0, 0, { turn: Math.PI / 2 }),
  step(2.2, 0, 0, { turn: -Math.PI / 2 }),
  step(1.4, 0, 0, FIRST),
  step(2.4, 1, 0, FIRST),
  step(1.4, 0, 0, FIRST),
  step(2.6, -1, 0, FIRST),
  step(1.2, 0, 0, FIRST),
  step(2, 0, 1, FIRST),
  step(2, 0, -1, FIRST),
  step(2, -1, -1, FIRST),
  step(1.4, 0, 0, FIRST),
  step(1.8, 0, 0, { mode: 'first', turn: 0.5 }),
  step(2.4, 0, 0, { mode: 'first', turn: 0.6 }),
  step(1.2, 0, 0),
]

const DEMO_LENGTH = DEMO.reduce((sum, entry) => sum + entry.seconds, 0)
const ARENA_RADIUS = 13
const LOOK_STEP = Math.PI / 6
const MOVING = LOCOMOTION.movingSpeed

export class PreviewDriver {
  readonly position = { x: 0, z: 2 }
  readonly keys: PreviewKeys = { forward: 0, strafe: 0, sprint: false }
  mode: FacingMode = 'third'
  facing = Math.PI
  look = Math.PI
  travel: number | null = null
  speed = 0
  turnInPlace = false
  private heading: number | null = null
  private readonly velocity = { x: 0, z: 0 }
  private readonly stride: StrideFacing = { facing: Math.PI, reverse: false }
  private demoClock = -1
  private demoStep = -1

  get demoRunning(): boolean {
    return this.demoClock >= 0
  }

  get backpedaling(): boolean {
    return this.mode === 'first' && this.stride.reverse && this.speed > MOVING
  }

  get strafing(): boolean {
    if (this.mode !== 'first' || this.heading === null || this.speed <= MOVING) return false
    const offset = Math.abs(shortestAngle(this.look, this.heading))
    return offset > 0.6 && offset < 2.5
  }

  toggleDemo(): boolean {
    this.demoClock = this.demoClock >= 0 ? -1 : 0
    this.demoStep = -1
    if (!this.demoRunning) this.setMode('third')
    return this.demoRunning
  }

  toggleMode(): FacingMode {
    this.setMode(this.mode === 'third' ? 'first' : 'third')
    return this.mode
  }

  turnStep(direction: 1 | -1): void {
    this.turnBy(direction * (this.mode === 'first' ? LOOK_STEP : Math.PI / 2))
  }

  update(delta: number, cameraYaw: number): void {
    const input = this.demoRunning ? this.demoInput(delta) : this.keys
    const basis = this.mode === 'first' ? this.look : cameraYaw
    const sin = Math.sin(basis)
    const cos = Math.cos(basis)
    let x = sin * input.forward + cos * input.strafe
    let z = -cos * input.forward + sin * input.strafe
    const length = Math.hypot(x, z)
    if (length > 1) {
      x /= length
      z /= length
    }
    const top = input.sprint ? DEFAULT_MOVE_LIMITS.runSpeed : DEFAULT_MOVE_LIMITS.walkSpeed
    this.velocity.x = damp(this.velocity.x, x * top, 7, delta)
    this.velocity.z = damp(this.velocity.z, z * top, 7, delta)
    this.position.x += this.velocity.x * delta
    this.position.z += this.velocity.z * delta
    const distance = Math.hypot(this.position.x, this.position.z)
    if (distance > ARENA_RADIUS) {
      this.position.x *= ARENA_RADIUS / distance
      this.position.z *= ARENA_RADIUS / distance
    }
    this.speed = Math.hypot(this.velocity.x, this.velocity.z)
    this.travel = this.speed > 0.05 ? Math.atan2(this.velocity.x, -this.velocity.z) : null
    this.heading = movementHeading(input.forward, input.strafe, basis)
    if (this.mode === 'first') this.steerFirstPerson()
    else this.steerThirdPerson()
  }

  private setMode(mode: FacingMode): void {
    if (mode === this.mode) return
    this.mode = mode
    this.look = this.facing
    this.stride.reverse = false
  }

  private turnBy(angle: number): void {
    if (this.mode === 'first') this.look = wrapAngle(this.look + angle)
    else this.facing = wrapAngle(this.facing + angle)
    this.turnInPlace = true
  }

  private steerThirdPerson(): void {
    if (this.heading !== null) {
      this.facing = this.heading
      this.turnInPlace = false
    }
    this.look = this.facing
  }

  private steerFirstPerson(): void {
    this.turnInPlace = true
    if (this.heading === null) {
      if (this.speed > MOVING) return
      this.facing = this.look
      this.stride.reverse = false
      return
    }
    firstPersonStride(this.heading, this.look, this.stride.reverse, this.stride)
    this.facing = this.stride.facing
  }

  private demoInput(delta: number): PreviewKeys {
    this.demoClock = (this.demoClock + delta) % DEMO_LENGTH
    let elapsed = 0
    let index = 0
    while (index < DEMO.length - 1 && elapsed + DEMO[index].seconds <= this.demoClock) {
      elapsed += DEMO[index].seconds
      index += 1
    }
    const entry = DEMO[index]
    if (index !== this.demoStep) {
      this.demoStep = index
      this.setMode(entry.mode)
      if (entry.turn !== 0) this.turnBy(entry.turn)
      if (index === 0) {
        this.position.x = 0
        this.position.z = 2
      }
    }
    return entry
  }
}
