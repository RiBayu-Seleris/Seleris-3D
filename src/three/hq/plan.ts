export const HQ = {
  halfWidth: 32,
  front: 35,
  back: -26,
  glassSide: 30.8,
  glassFront: 33.9,
  glassBack: -24.8,
  floor: 8.4,
  slab: 0.6,
  levels: 3,
  roof: 25.2,
  parapetTop: 26.7,
  voidRadius: 13,
  canopyFront: 42,
  canopyHalfWidth: 12,
  canopyY: 6.4,
  elevatorX: 13.4,
  elevatorZ: -13.4,
  elevatorRadius: 1.55,
  smiWallZ: -15.2,
  smiHalfWidth: 9.6,
  smiCenterHalfWidth: 5.6,
  domeHeight: 3.6,
  pavilion: { x0: -13, x1: 13, z0: -24.4, z1: -14.4, height: 6 },
  welcomeWallX: -14.5,
  canopyCenter: 13.2,
  roomStart: 16.7,
  roomDepth: 13.9,
  square: 16.7,
  wallThickness: 0.4,
  doorWidth: 4.8,
  doorHeight: 4,
  balconyRadius: 15.1,
} as const

export const HQ_CEILING = HQ.floor - HQ.slab

export const HQ_LEVEL_TOPS = [0, HQ.floor, HQ.floor * 2] as const

export type HQLevel = 0 | 1 | 2

export function levelOf(y: number): HQLevel {
  const level = Math.floor((y + 0.6) / HQ.floor)
  return level <= 0 ? 0 : level >= 2 ? 2 : 1
}

export function levelBase(level: number): number {
  return level * HQ.floor
}

export const ELEVATOR_DOOR_ANGLE = Math.atan2(-HQ.elevatorX, HQ.elevatorZ)

export interface HQGalleryPlace {
  readonly level: 1 | 2
  readonly angle: number
  readonly galleryIndex: number
}

export const HQ_GALLERY_PLACES: readonly HQGalleryPlace[] = [
  { level: 1, angle: Math.PI / 2, galleryIndex: 0 },
  { level: 1, angle: Math.PI, galleryIndex: 1 },
  { level: 1, angle: (Math.PI * 3) / 2, galleryIndex: 2 },
  { level: 2, angle: Math.PI / 2, galleryIndex: 3 },
  { level: 2, angle: Math.PI, galleryIndex: 4 },
  { level: 2, angle: (Math.PI * 3) / 2, galleryIndex: 5 },
]
