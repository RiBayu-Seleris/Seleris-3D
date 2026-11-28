import { clamp } from '../../lib/math'
import { IS_HQ } from '../../lib/variant'
import { GALLERY_FRAMES, ROOM, worldToGallery } from '../architecture/galleries'
import { ATRIUM, EYE_HEIGHT, HALL, INSTALLATION } from '../architecture/plan'
import { HQ_PLINTH_LIMIT, hqUpperWalkable, hqWalkable } from '../hq/layout'
import { levelBase, levelOf } from '../hq/plan'

const ATRIUM_LIMIT = ATRIUM.inradius - 1.4
const PLINTH_LIMIT = INSTALLATION.plinthRadius + 0.45
const DOORWAY_HALF = ATRIUM.entranceWidth / 2 - 0.45
const HALL_HALF = HALL.halfWidth - 0.45
const HALL_START = HALL.start + 0.2
const HALL_END = HALL.end - 0.9

export type WalkRegionTest = (x: number, z: number, level: number) => boolean

const blockers: WalkRegionTest[] = []

export function addWalkBlocker(test: WalkRegionTest): () => void {
  blockers.push(test)
  return () => {
    const index = blockers.indexOf(test)
    if (index >= 0) blockers.splice(index, 1)
  }
}

export function walkLevel(y: number): number {
  return IS_HQ ? levelOf(y) : 0
}

export function walkEyeHeight(y: number): number {
  return IS_HQ ? levelBase(levelOf(y)) + EYE_HEIGHT : EYE_HEIGHT
}

function inGallery(x: number, z: number): boolean {
  for (const frame of GALLERY_FRAMES) {
    const [lx, lz] = worldToGallery(frame, x, z)
    if (lz <= -0.2 && lz >= -ROOM.depth + 0.6 && lx >= frame.left + 0.55 && lx <= frame.right - 0.55) return true
    if (lz > -0.6 && lz <= ROOM.start - ATRIUM_LIMIT + 0.6 && Math.abs(lx) <= ROOM.vestibuleHalfWidth - 0.5) return true
  }
  return false
}

export function isWalkable(x: number, z: number, level = 0): boolean {
  if (blockers.some((test) => test(x, z, level))) return false
  if (IS_HQ) return level === 0 ? hqWalkable(x, z) : hqUpperWalkable(x, z, level)
  if (inGallery(x, z)) return true
  const radius = Math.hypot(x, z)
  if (radius <= ATRIUM_LIMIT && radius >= PLINTH_LIMIT) return true
  if (Math.abs(x) <= DOORWAY_HALF && z >= ATRIUM_LIMIT - 0.8 && z <= HALL_START + 0.5) return true
  return Math.abs(x) <= HALL_HALF && z >= HALL_START && z <= HALL_END
}

export function constrainStep(fromX: number, fromZ: number, toX: number, toZ: number, level = 0): [number, number] {
  if (isWalkable(toX, toZ, level) || !isWalkable(fromX, fromZ, level)) return [toX, toZ]
  const radius = Math.hypot(toX, toZ)
  const fromRadius = Math.hypot(fromX, fromZ)
  if (IS_HQ && level === 0 && radius > 0.001 && radius < HQ_PLINTH_LIMIT) {
    const scale = (HQ_PLINTH_LIMIT + 0.01) / radius
    if (isWalkable(toX * scale, toZ * scale, level)) return [toX * scale, toZ * scale]
  }
  if (!IS_HQ && radius > 0.001 && fromRadius <= ATRIUM_LIMIT + 0.01) {
    const clamped = clamp(radius, PLINTH_LIMIT, ATRIUM_LIMIT)
    const x = (toX / radius) * clamped
    const z = (toZ / radius) * clamped
    if (isWalkable(x, z, level)) return [x, z]
  }
  if (isWalkable(toX, fromZ, level)) return [toX, fromZ]
  if (isWalkable(fromX, toZ, level)) return [fromX, toZ]
  return [fromX, fromZ]
}
