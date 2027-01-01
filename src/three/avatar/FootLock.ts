import { Quaternion, Vector3, type Object3D } from 'three'
import { damp } from '../../lib/math'
import { createLeg, NOT_STEPPING, type Contact, type Grip, type Leg } from './footLeg'
import { reachAnkle } from './legReach'

export const FOOT_LOCK = {
  heelPlant: 0.035,
  toePlant: 0.03,
  plantSpeed: 0.35,
  releaseSpeed: 1.2,
  bodyStill: 0.6,
  groundSmoothing: 25,
  braking: 1.5,
  runFrom: 3,
  maxReach: 0.3,
  release: 10,
  teleport: 1,
  stepSeconds: 0.26,
  stepHeight: 0.07,
  stepLiftShare: 0.4,
  settleAfter: 0.25,
  settleDistance: 0.12,
} as const

const SIDES = ['L', 'R'] as const
const heel = new Vector3()
const toe = new Vector3()
const goal = new Vector3()
const rootWorld = new Quaternion()
const heelGrip: Grip = { plants: false, holds: false }
const toeGrip: Grip = { plants: false, holds: false }

function planarDistance(a: Vector3, b: Vector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z)
}

function readGrip(out: Grip, down: boolean, speed: number, settling: boolean): void {
  out.plants = down && (settling || speed < FOOT_LOCK.plantSpeed)
  out.holds = down && (settling || speed < FOOT_LOCK.releaseSpeed)
}

export class FootLock {
  private readonly legs: Leg[]
  private readonly root: Object3D
  private readonly rootAt = new Vector3()
  private readonly lastRoot = new Vector3()
  private readonly sideAxis = new Vector3()
  private hasRoot = false
  private groundSpeed = 0
  private standingTime = 0

  constructor(model: Object3D, root: Object3D) {
    this.root = root
    root.updateMatrixWorld(true)
    const base = root.getWorldPosition(new Vector3()).y
    this.legs = SIDES.flatMap((side) => createLeg(model, side, base))
  }

  get planted(): number {
    return this.legs.filter((leg) => leg.contact !== null).length
  }

  get stepping(): boolean {
    return this.legs.some((leg) => leg.stepTime >= 0)
  }

  reset(): void {
    for (const leg of this.legs) {
      leg.contact = null
      leg.offset.set(0, 0, 0)
      leg.stepTime = NOT_STEPPING
      leg.tracked = false
    }
    this.groundSpeed = 0
    this.standingTime = 0
  }

  update(delta: number, bodySpeed: number, standing = false): void {
    if (delta <= 0 || this.legs.length === 0) return
    this.root.updateMatrixWorld(true)
    this.root.getWorldPosition(this.rootAt)
    const moved = this.hasRoot ? planarDistance(this.rootAt, this.lastRoot) : 0
    if (moved > FOOT_LOCK.teleport) this.reset()
    this.lastRoot.copy(this.rootAt)
    this.hasRoot = true
    this.sideAxis.set(1, 0, 0).applyQuaternion(this.root.getWorldQuaternion(rootWorld))
    const previousSpeed = this.groundSpeed
    if (moved <= FOOT_LOCK.teleport) this.groundSpeed = damp(this.groundSpeed, moved / delta, FOOT_LOCK.groundSmoothing, delta)
    const change = this.groundSpeed - previousSpeed
    const braking = change < -FOOT_LOCK.braking * delta
    const settling = change <= 1e-4 && (braking || this.groundSpeed < FOOT_LOCK.bodyStill)
    const running = bodySpeed >= FOOT_LOCK.runFrom
    for (const leg of this.legs) this.updateLeg(leg, delta, settling, running)
    this.standingTime = standing ? this.standingTime + delta : 0
    if (this.standingTime >= FOOT_LOCK.settleAfter) this.settle()
  }

  private updateLeg(leg: Leg, delta: number, settling: boolean, running: boolean): void {
    leg.foot.getWorldPosition(heel)
    leg.toe.getWorldPosition(toe)
    const heelSpeed = leg.tracked ? planarDistance(heel, leg.lastHeel) / delta : 0
    const toeSpeed = leg.tracked ? planarDistance(toe, leg.lastToe) / delta : 0
    leg.lastHeel.copy(heel)
    leg.lastToe.copy(toe)
    leg.tracked = true
    readGrip(heelGrip, heel.y - this.rootAt.y - leg.heelRest < FOOT_LOCK.heelPlant, heelSpeed, settling)
    readGrip(toeGrip, toe.y - this.rootAt.y - leg.toeRest < FOOT_LOCK.toePlant, toeSpeed, settling)
    let lift = 0
    if (leg.stepTime >= 0) lift = this.advanceStep(leg, delta)
    else {
      if (running) leg.contact = null
      else this.updateContact(leg, settling)
      if (leg.stepTime < 0) this.follow(leg, delta)
    }
    if (lift === 0 && leg.offset.lengthSq() < 1e-10) return
    goal.set(heel.x + leg.offset.x, heel.y + lift, heel.z + leg.offset.z)
    reachAnkle(leg, goal, this.sideAxis)
  }

  private updateContact(leg: Leg, settling: boolean): void {
    if (leg.contact === null) {
      if (heelGrip.plants) this.plant(leg, 'heel', heel)
      else if (toeGrip.plants) this.plant(leg, 'toe', toe)
      return
    }
    if (leg.contact === 'heel' && !heelGrip.holds) {
      if (toeGrip.holds) this.shift(leg, 'toe', toe, heel)
      else leg.contact = null
    } else if (leg.contact === 'toe' && !toeGrip.holds) {
      if (heelGrip.holds) this.shift(leg, 'heel', heel, toe)
      else leg.contact = null
    }
    const anchor = leg.contact === 'heel' ? heel : toe
    if (!leg.contact || planarDistance(anchor, leg.lock) <= FOOT_LOCK.maxReach) return
    leg.offset.set(leg.lock.x - anchor.x, 0, leg.lock.z - anchor.z)
    if (settling) this.startStep(leg)
    else leg.contact = null
  }

  private follow(leg: Leg, delta: number): void {
    if (leg.contact === null) {
      leg.offset.multiplyScalar(Math.exp(-FOOT_LOCK.release * delta))
      return
    }
    const anchor = leg.contact === 'heel' ? heel : toe
    leg.offset.set(leg.lock.x - anchor.x, 0, leg.lock.z - anchor.z)
  }

  private plant(leg: Leg, contact: Contact, point: Vector3): void {
    leg.contact = contact
    leg.lock.set(point.x + leg.offset.x, point.y, point.z + leg.offset.z)
  }

  private shift(leg: Leg, contact: Contact, next: Vector3, previous: Vector3): void {
    leg.lock.x += next.x - previous.x
    leg.lock.z += next.z - previous.z
    leg.contact = contact
  }

  private startStep(leg: Leg): void {
    leg.stepFrom.copy(leg.offset)
    leg.stepTime = 0
    leg.contact = null
  }

  private advanceStep(leg: Leg, delta: number): number {
    leg.stepTime += delta
    const progress = Math.min(leg.stepTime / FOOT_LOCK.stepSeconds, 1)
    const eased = progress * progress * (3 - 2 * progress)
    leg.offset.copy(leg.stepFrom).multiplyScalar(1 - eased)
    const height = Math.min(FOOT_LOCK.stepHeight, leg.stepFrom.length() * FOOT_LOCK.stepLiftShare)
    if (progress >= 1) leg.stepTime = NOT_STEPPING
    return Math.sin(Math.PI * progress) * height
  }

  private settle(): void {
    if (this.stepping) return
    let farthest: Leg | null = null
    let reach: number = FOOT_LOCK.settleDistance
    for (const leg of this.legs) {
      const distance = Math.hypot(leg.offset.x, leg.offset.z)
      if (leg.contact && distance > reach) {
        farthest = leg
        reach = distance
      }
    }
    if (farthest) this.startStep(farthest)
  }
}
