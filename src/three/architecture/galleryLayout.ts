import type { GalleryId } from '../../content/galleries'

export interface LocalObstacle {
  readonly x: number
  readonly z: number
  readonly radius: number
}

export const PATH_OBSTACLES: Readonly<Record<GalleryId, readonly LocalObstacle[]>> = {
  beginning: [
    { x: -1.6, z: -3.9, radius: 1.35 },
    { x: -1.6, z: -9.9, radius: 1.35 },
  ],
  innovation: [{ x: 0, z: -7.4, radius: 2.2 }],
  milestones: [],
  ecosystem: [{ x: 0, z: -6, radius: 1.7 }],
  people: [],
  future: [{ x: -1.7, z: -9.2, radius: 1.9 }],
}

export const COVERED_SLITS: Readonly<Record<GalleryId, readonly number[] | 'all'>> = {
  beginning: [],
  innovation: [0],
  milestones: 'all',
  ecosystem: [],
  people: 'all',
  future: [],
}
