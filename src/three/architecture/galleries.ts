import { GALLERIES, type GalleryId } from '../../content/galleries'
import type { Vec3 } from '../../lib/math'
import { IS_HQ } from '../../lib/variant'
import { HQ, HQ_CEILING, HQ_GALLERY_PLACES, levelBase, levelOf } from '../hq/plan'
import { ATRIUM, GALLERY_SIDES, RING, sideAngle } from './plan'

export interface RoomSpec {
  readonly start: number
  readonly depth: number
  readonly height: number
  readonly halfWidth: number
  readonly hallSideHalfWidth: number
  readonly vestibuleHalfWidth: number
}

const MUSEUM_ROOM: RoomSpec = {
  start: 19.4,
  depth: RING.outerInradius - RING.wallThickness - 19.4,
  height: 7,
  halfWidth: 8.4,
  hallSideHalfWidth: 5,
  vestibuleHalfWidth: ATRIUM.portalWidth / 2,
}

const HQ_ROOM: RoomSpec = {
  start: HQ.roomStart,
  depth: HQ.roomDepth,
  height: HQ_CEILING,
  halfWidth: 8.4,
  hallSideHalfWidth: 5,
  vestibuleHalfWidth: HQ.doorWidth / 2,
}

export const ROOM: RoomSpec = IS_HQ ? HQ_ROOM : MUSEUM_ROOM

export interface GalleryFrame {
  readonly id: GalleryId
  readonly index: number
  readonly angle: number
  readonly origin: readonly [number, number]
  readonly left: number
  readonly right: number
  readonly level: number
  readonly floorY: number
}

function frameAngle(index: number): { angle: number; level: number } {
  if (!IS_HQ) return { angle: sideAngle(GALLERY_SIDES[index]), level: 0 }
  const place = HQ_GALLERY_PLACES.find((item) => item.galleryIndex === index)
  return place ? { angle: place.angle, level: place.level } : { angle: 0, level: 1 }
}

export const GALLERY_FRAMES: readonly GalleryFrame[] = GALLERIES.map((gallery, index) => {
  const { angle, level } = frameAngle(index)
  return {
    id: gallery.id,
    index,
    angle,
    origin: [Math.sin(angle) * ROOM.start, -Math.cos(angle) * ROOM.start],
    left: gallery.id === 'beginning' ? -ROOM.hallSideHalfWidth : -ROOM.halfWidth,
    right: gallery.id === 'future' ? ROOM.hallSideHalfWidth : ROOM.halfWidth,
    level,
    floorY: levelBase(level),
  }
})

export function frameOf(id: GalleryId): GalleryFrame {
  const frame = GALLERY_FRAMES.find((item) => item.id === id)
  if (!frame) throw new Error(`Unknown gallery frame: ${id}`)
  return frame
}

export function galleryToWorld(frame: GalleryFrame, x: number, y: number, z: number): Vec3 {
  const c = Math.cos(frame.angle)
  const s = Math.sin(frame.angle)
  return [frame.origin[0] + x * c - z * s, frame.floorY + y, frame.origin[1] + x * s + z * c]
}

export function worldToGallery(frame: GalleryFrame, x: number, z: number): [number, number] {
  const c = Math.cos(frame.angle)
  const s = Math.sin(frame.angle)
  const dx = x - frame.origin[0]
  const dz = z - frame.origin[1]
  return [dx * c + dz * s, -dx * s + dz * c]
}

export function galleryAt(x: number, z: number, y = 0): GalleryFrame | null {
  const level = IS_HQ ? levelOf(y) : 0
  const reach = IS_HQ ? 0.6 : 4
  for (const frame of GALLERY_FRAMES) {
    if (frame.level !== level) continue
    const [lx, lz] = worldToGallery(frame, x, z)
    if (lz > reach || lz < -ROOM.depth - 0.5) continue
    if (lz <= 0.2 && lx >= frame.left - 0.5 && lx <= frame.right + 0.5) return frame
    if (lz > 0.2 && Math.abs(lx) <= ROOM.vestibuleHalfWidth + 0.2) return frame
  }
  return null
}

export function roomCenterX(frame: GalleryFrame): number {
  return (frame.left + frame.right) / 2
}
