import gsap from 'gsap'
import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import { DEFAULT_MOVE_LIMITS } from '../../../shared/movement'
import { clamp, damp } from '../../lib/math'
import { registerDirector, type DirectorHandle, type TravelRequest } from '../../state/cameraBridge'
import { useExperience } from '../../state/experience'
import type { WalkAxes } from '../../state/walkInput'
import { setElevatorDoors } from '../hq/elevatorState'
import { anchorFromStation, buildPlan, type PathAnchor, type PathSegment } from './CameraPath'
import { CameraTransition, type CameraPose } from './CameraTransition'
import type { LookRange, SceneCameraConfig } from './SceneCameraConfig'
import { ThirdPersonRig } from './thirdPerson'
import { constrainStep, walkEyeHeight, walkLevel } from './walkArea'

export interface TravelOptions extends TravelRequest {
  readonly instant?: boolean
}

const DRAG_SENSITIVITY = 0.0034
const PARALLAX_YAW = 0.026
const PARALLAX_PITCH = 0.018
const WALK_SPEED = DEFAULT_MOVE_LIMITS.walkSpeed
const RUN_SPEED = DEFAULT_MOVE_LIMITS.runSpeed
const TURN_SPEED = 1.55
const PITCH_SPEED = 0.9
const WALK_FOV = 62

function fitFov(fov: number, aspect: number): number {
  if (aspect >= 1.45) return fov
  const reference = 1.6
  const horizontal = 2 * Math.atan(Math.tan(MathUtils.degToRad(fov) / 2) * reference)
  const vertical = MathUtils.radToDeg(2 * Math.atan(Math.tan(horizontal / 2) / Math.max(aspect, 0.4)))
  const blend = clamp((1.45 - aspect) / 0.9, 0, 1)
  return Math.min(MathUtils.lerp(fov, vertical, 0.78 * blend + 0.22 * blend * blend), 86)
}

export class CameraDirector implements DirectorHandle {
  private camera: PerspectiveCamera | null = null
  private readonly pose: CameraPose = { position: new Vector3(0, 30, 140), yaw: 0, pitch: 0, fov: 32 }
  private readonly offset = { yaw: 0, pitch: 0 }
  private readonly offsetGoal = { yaw: 0, pitch: 0 }
  private readonly parallax = { yaw: 0, pitch: 0 }
  private readonly parallaxGoal = { yaw: 0, pitch: 0 }
  private readonly velocity = { x: 0, z: 0, turn: 0, pitch: 0 }
  private range: LookRange = { yaw: 0.2, pitchUp: 0.1, pitchDown: 0.1 }
  private tween: gsap.core.Animation | null = null
  private settle: ((completed: boolean) => void) | null = null
  private appliedFov = 0
  private walkMode = false
  private riding = false
  private readonly rig = new ThirdPersonRig()
  private stepBlocked = false
  private groundSpeed = 0

  attach(camera: PerspectiveCamera): void {
    this.camera = camera
    this.appliedFov = 0
    this.update(0, camera.aspect)
  }

  get traveling(): boolean {
    return this.tween !== null
  }

  get walking(): boolean {
    return this.walkMode
  }

  get locked(): boolean {
    return this.riding
  }

  get speed(): number {
    return this.walkMode ? Math.hypot(this.velocity.x, this.velocity.z) : 0
  }

  get travelSpeed(): number {
    return this.walkMode ? this.groundSpeed : 0
  }

  get blocked(): boolean {
    return this.walkMode && this.stepBlocked
  }

  reconcile(x: number, z: number, tolerance: number): void {
    if (!this.walkMode) return
    const position = this.pose.position
    if (Math.hypot(position.x - x, position.z - z) <= tolerance) return
    position.x = x
    position.z = z
  }

  get avatarVisible(): boolean {
    return this.walkMode && this.rig.avatarVisible
  }

  get position(): Vector3 {
    return this.pose.position
  }

  get yaw(): number {
    return this.pose.yaw
  }

  groundPosition(): [number, number] {
    return [this.pose.position.x, this.pose.position.z]
  }

  elevation(): number {
    return this.pose.position.y
  }

  place(station: SceneCameraConfig): void {
    this.cancel()
    this.walkMode = false
    const anchor = anchorFromStation(station)
    this.pose.position.set(...anchor.position)
    this.pose.yaw = anchor.yaw
    this.pose.pitch = anchor.pitch
    this.pose.fov = anchor.fov
    this.resetOffsets()
    this.range = station.look
  }

  travelTo(station: SceneCameraConfig, options: TravelOptions = {}): Promise<boolean> {
    if (options.instant) {
      this.place(station)
      return Promise.resolve(true)
    }
    const from = this.snapshot()
    this.cancel()
    this.walkMode = false
    this.resetOffsets()
    this.pose.yaw = from.yaw
    this.pose.pitch = from.pitch
    const plan = buildPlan(from, station)
    const speed = station.speed * (options.speedScale ?? 1)
    return new Promise<boolean>((resolve) => {
      this.settle = resolve
      const finish = () => {
        this.setRiding(false)
        this.tween = null
        this.settle = null
        this.range = station.look
        setElevatorDoors(true)
        resolve(true)
      }
      const single = plan.length === 1 ? plan[0] : null
      if (single && single.kind === 'move') {
        const transition = new CameraTransition(single.anchors, speed, station.minDuration, station.maxDuration)
        const progress = { value: 0 }
        this.tween = gsap.to(progress, {
          value: 1,
          duration: options.duration ?? transition.duration,
          ease: options.ease ?? station.ease,
          onUpdate: () => transition.sample(progress.value, this.pose),
          onComplete: () => {
            transition.sample(1, this.pose)
            finish()
          },
        })
        return
      }
      const timeline = gsap.timeline({ onComplete: finish })
      let inside = false
      for (const segment of plan) {
        if (segment.kind === 'turn' && !inside) {
          timeline.call(() => this.setRiding(true))
          inside = true
        }
        if (segment.kind === 'move' && inside) {
          timeline.call(() => this.setRiding(false))
          inside = false
        }
        this.schedule(timeline, segment, speed)
      }
      this.tween = timeline
    })
  }

  private setRiding(value: boolean): void {
    if (this.riding === value) return
    this.riding = value
    useExperience.getState().setLiftRiding(value)
    if (value) {
      this.range = { yaw: Math.PI, pitchUp: 0.8, pitchDown: 0.6 }
      return
    }
    this.offsetGoal.yaw = 0
    this.offsetGoal.pitch = 0
  }

  private schedule(timeline: gsap.core.Timeline, segment: PathSegment, speed: number): void {
    if (segment.kind === 'pause') {
      timeline.call(() => setElevatorDoors(segment.doorsOpen))
      timeline.to({}, { duration: segment.duration })
      return
    }
    if (segment.kind === 'move') {
      const transition = new CameraTransition(segment.anchors, speed * 0.85, 1.2, 11)
      const progress = { value: 0 }
      timeline.to(progress, {
        value: 1,
        duration: transition.duration,
        ease: 'power2.inOut',
        onUpdate: () => transition.sample(progress.value, this.pose),
      })
      return
    }
    const { from, to } = segment
    const blend = { value: 0 }
    timeline.to(blend, {
      value: 1,
      duration: segment.duration,
      ease: 'sine.inOut',
      onUpdate: () => {
        const t = blend.value
        this.pose.position.set(
          from.position[0] + (to.position[0] - from.position[0]) * t,
          from.position[1] + (to.position[1] - from.position[1]) * t,
          from.position[2] + (to.position[2] - from.position[2]) * t,
        )
        this.pose.yaw = from.yaw + (to.yaw - from.yaw) * t
        this.pose.pitch = from.pitch + (to.pitch - from.pitch) * t
        this.pose.fov = from.fov + (to.fov - from.fov) * t
      },
    })
  }

  skip(): void {
    this.tween?.progress(1)
  }

  cancel(): void {
    this.setRiding(false)
    setElevatorDoors(true)
    if (this.tween) {
      this.tween.kill()
      this.tween = null
    }
    if (this.settle) {
      const settle = this.settle
      this.settle = null
      settle(false)
    }
  }

  startWalk(): void {
    if (this.walkMode) return
    this.cancel()
    this.pose.yaw += this.offset.yaw
    this.pose.pitch += this.offset.pitch
    this.resetOffsets()
    this.parallaxGoal.yaw = 0
    this.parallaxGoal.pitch = 0
    this.velocity.x = 0
    this.velocity.z = 0
    this.velocity.turn = 0
    this.velocity.pitch = 0
    this.groundSpeed = 0
    this.walkMode = true
  }

  walk(delta: number, input: WalkAxes): void {
    if (!this.walkMode || delta <= 0) return
    const speed = input.sprint ? RUN_SPEED : WALK_SPEED
    this.velocity.turn = damp(this.velocity.turn, input.turn * TURN_SPEED, 10, delta)
    this.velocity.pitch = damp(this.velocity.pitch, input.pitch * PITCH_SPEED, 10, delta)
    this.pose.yaw += this.velocity.turn * delta
    this.pose.pitch = clamp(this.pose.pitch + this.velocity.pitch * delta, -0.6, 0.8)
    const yaw = this.pose.yaw
    let x = Math.sin(yaw) * input.forward + Math.cos(yaw) * input.strafe
    let z = -Math.cos(yaw) * input.forward + Math.sin(yaw) * input.strafe
    const length = Math.hypot(x, z)
    if (length > 1) {
      x /= length
      z /= length
    }
    this.velocity.x = damp(this.velocity.x, x * speed, 7, delta)
    this.velocity.z = damp(this.velocity.z, z * speed, 7, delta)
    const position = this.pose.position
    const [nextX, nextZ] = constrainStep(
      position.x,
      position.z,
      position.x + this.velocity.x * delta,
      position.z + this.velocity.z * delta,
      walkLevel(position.y),
    )
    const wanted = Math.hypot(this.velocity.x, this.velocity.z) * delta
    const moved = Math.hypot(nextX - position.x, nextZ - position.z)
    this.stepBlocked = wanted > 0.0005 && moved < wanted * 0.5
    this.groundSpeed = damp(this.groundSpeed, moved / delta, 14, delta)
    position.x = nextX
    position.z = nextZ
    position.y = damp(position.y, walkEyeHeight(position.y), 3.5, delta)
    this.pose.fov = damp(this.pose.fov, WALK_FOV, 2.5, delta)
  }

  look(deltaX: number, deltaY: number): void {
    if (this.tween && !this.riding) return
    if (this.walkMode) {
      this.pose.yaw += deltaX * DRAG_SENSITIVITY
      this.pose.pitch = clamp(this.pose.pitch - deltaY * DRAG_SENSITIVITY, -0.6, 0.8)
      return
    }
    this.offsetGoal.yaw = clamp(this.offsetGoal.yaw + deltaX * DRAG_SENSITIVITY, -this.range.yaw, this.range.yaw)
    this.offsetGoal.pitch = clamp(
      this.offsetGoal.pitch - deltaY * DRAG_SENSITIVITY,
      -this.range.pitchDown,
      this.range.pitchUp,
    )
  }

  lookRate(turn: number, pitch: number, delta: number): void {
    if ((this.tween && !this.riding) || this.walkMode) return
    this.offsetGoal.yaw = clamp(this.offsetGoal.yaw + turn * TURN_SPEED * 0.7 * delta, -this.range.yaw, this.range.yaw)
    this.offsetGoal.pitch = clamp(
      this.offsetGoal.pitch + pitch * PITCH_SPEED * 0.7 * delta,
      -this.range.pitchDown,
      this.range.pitchUp,
    )
  }

  setParallax(x: number, y: number): void {
    if (this.walkMode) return
    this.parallaxGoal.yaw = clamp(x, -1, 1) * PARALLAX_YAW
    this.parallaxGoal.pitch = clamp(-y, -1, 1) * PARALLAX_PITCH
  }

  update(delta: number, aspect: number): void {
    const camera = this.camera
    if (!camera) return
    this.offset.yaw = damp(this.offset.yaw, this.offsetGoal.yaw, 7, delta)
    this.offset.pitch = damp(this.offset.pitch, this.offsetGoal.pitch, 7, delta)
    this.parallax.yaw = damp(this.parallax.yaw, this.parallaxGoal.yaw, 2.4, delta)
    this.parallax.pitch = damp(this.parallax.pitch, this.parallaxGoal.pitch, 2.4, delta)
    const yaw = this.pose.yaw + this.offset.yaw + this.parallax.yaw
    const pitch = clamp(this.pose.pitch + this.offset.pitch + this.parallax.pitch, -1.2, 1.3)
    const third = this.walkMode && useExperience.getState().viewMode === 'third'
    this.rig.place(camera.position, this.pose.position, yaw, pitch, third, delta)
    camera.rotation.set(pitch, -yaw, 0, 'YXZ')
    const fov = fitFov(this.pose.fov, aspect)
    if (Math.abs(fov - this.appliedFov) > 0.001) {
      camera.fov = fov
      camera.updateProjectionMatrix()
      this.appliedFov = fov
    }
  }

  private resetOffsets(): void {
    this.offset.yaw = 0
    this.offset.pitch = 0
    this.offsetGoal.yaw = 0
    this.offsetGoal.pitch = 0
  }

  private snapshot(): PathAnchor {
    return {
      position: [this.pose.position.x, this.pose.position.y, this.pose.position.z],
      yaw: this.pose.yaw + this.offset.yaw,
      pitch: this.pose.pitch + this.offset.pitch,
      fov: this.pose.fov,
    }
  }
}

export const director = new CameraDirector()
registerDirector(director)
