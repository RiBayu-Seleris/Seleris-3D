import type { Vector3 } from 'three'
import { clamp, damp } from '../../lib/math'
import { EYE_HEIGHT } from '../architecture/plan'
import { isWalkable, walkLevel } from './walkArea'

export type ViewMode = 'first' | 'third'
export type WalkableTest = (x: number, z: number, level: number) => boolean

export const THIRD_PERSON = {
  distance: 3.1,
  rise: 0.3,
  shoulder: 0.36,
  pivotDrop: 0.14,
  samples: 16,
  floorClearance: 0.4,
  ceilingClearance: 1.1,
  avatarVisibleFrom: 0.85,
} as const

export function clearDistance(
  x: number,
  z: number,
  directionX: number,
  directionZ: number,
  level: number,
  maxDistance: number,
  walkable: WalkableTest = isWalkable,
): number {
  const step = maxDistance / THIRD_PERSON.samples
  for (let index = 1; index <= THIRD_PERSON.samples; index += 1) {
    const distance = step * index
    if (!walkable(x + directionX * distance, z + directionZ * distance, level)) return step * (index - 1)
  }
  return maxDistance
}

export class ThirdPersonRig {
  private boomLength = 0
  private shoulderOffset = 0

  get boom(): number {
    return this.boomLength
  }

  get avatarVisible(): boolean {
    return this.boomLength >= THIRD_PERSON.avatarVisibleFrom
  }

  place(out: Vector3, eye: Vector3, yaw: number, pitch: number, active: boolean, delta: number, walkable: WalkableTest = isWalkable): void {
    const sin = Math.sin(yaw)
    const cos = Math.cos(yaw)
    const level = walkLevel(eye.y)
    let shoulderGoal = 0
    let boomGoal = 0
    if (active) {
      shoulderGoal = walkable(eye.x + cos * THIRD_PERSON.shoulder, eye.z + sin * THIRD_PERSON.shoulder, level) ? THIRD_PERSON.shoulder : 0
      const baseX = eye.x + cos * shoulderGoal
      const baseZ = eye.z + sin * shoulderGoal
      boomGoal = clearDistance(baseX, baseZ, -sin, cos, level, THIRD_PERSON.distance, walkable)
    }
    const boomRate = boomGoal < this.boomLength ? 22 : 3.2
    this.boomLength = damp(this.boomLength, boomGoal, boomRate, delta)
    this.shoulderOffset = damp(this.shoulderOffset, shoulderGoal, boomGoal < this.boomLength ? 22 : 4, delta)
    if (this.boomLength < 0.002 && boomGoal === 0) this.boomLength = 0
    const reach = this.boomLength / THIRD_PERSON.distance
    const cosPitch = Math.cos(pitch)
    const baseY = eye.y - THIRD_PERSON.pivotDrop * reach + THIRD_PERSON.rise * reach
    out.set(
      eye.x + cos * this.shoulderOffset - sin * cosPitch * this.boomLength,
      baseY - Math.sin(pitch) * this.boomLength,
      eye.z + sin * this.shoulderOffset + cos * cosPitch * this.boomLength,
    )
    const floor = eye.y - EYE_HEIGHT
    out.y = clamp(out.y, floor + THIRD_PERSON.floorClearance, eye.y + THIRD_PERSON.ceilingClearance)
  }
}
