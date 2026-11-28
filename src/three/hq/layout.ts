import { GALLERY_FRAMES, ROOM, worldToGallery } from '../architecture/galleries'
import { INSTALLATION, polar } from '../architecture/plan'
import { HQ } from './plan'

export interface HQCircle {
  readonly x: number
  readonly z: number
  readonly radius: number
  readonly level?: number
}

export interface HQRect {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export interface HQLounge {
  readonly x: number
  readonly z: number
  readonly alongX: boolean
}

export const VOID_COLUMNS: readonly HQCircle[] = Array.from({ length: 8 }, (_, index) => {
  const [x, , z] = polar(HQ.voidRadius + 0.9, (Math.PI / 8) * (2 * index + 1))
  return { x, z, radius: 0.38 }
})

export const PERIMETER_COLUMNS: readonly HQCircle[] = [-1, 1].flatMap((sign) => {
  const list: HQCircle[] = []
  for (let z = HQ.glassBack + 1.6; z <= HQ.glassFront - 1.4; z += 8) list.push({ x: sign * (HQ.glassSide - 1.6), z, radius: 0.34 })
  return list
})

export const ELEVATOR: HQCircle = { x: HQ.elevatorX, z: HQ.elevatorZ, radius: HQ.elevatorRadius }

export const RECEPTION: HQRect = { x0: -9.5, x1: -6.1, z0: HQ.smiWallZ + 1.9, z1: HQ.smiWallZ + 2.8 }

export const WELCOME_WALL: HQRect = { x0: HQ.welcomeWallX - 0.15, x1: HQ.welcomeWallX + 0.15, z0: 5, z1: 15 }

export const DIRECTORY: HQRect = { x0: 16.9, x1: 18.3, z0: -9.24, z1: -9 }

export const LOUNGES: readonly HQLounge[] = [
  { x: 20.5, z: 25.5, alongX: true },
  { x: -20.5, z: 25.5, alongX: true },
  { x: 20.5, z: 14.5, alongX: true },
  { x: -20.5, z: 14.5, alongX: true },
]

export const ROOM_HEIGHT = 3.2

export const MEETING_ROOMS: readonly HQRect[] = [
  { x0: 22.2, x1: HQ.glassSide - 0.06, z0: -14.5, z1: -5.5 },
  { x0: 22.2, x1: HQ.glassSide - 0.06, z0: -4.5, z1: 4.5 },
  { x0: -HQ.glassSide + 0.06, x1: -22.2, z0: -14.5, z1: -5.5 },
  { x0: -HQ.glassSide + 0.06, x1: -22.2, z0: -4.5, z1: 4.5 },
]

export const LOUNGE_HALF = { long: 1.35, short: 1.95 } as const

export interface HQSeat {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly faceX: number
  readonly faceZ: number
  readonly alongX: boolean
}

export const SEATS: readonly HQSeat[] = LOUNGES.flatMap((lounge, index) =>
  [-1, 1].map((side, offset) => {
    const faceX = lounge.alongX ? 0 : -side
    const faceZ = lounge.alongX ? -side : 0
    return {
      id: `seat-${index * 2 + offset + 1}`,
      x: lounge.x + (lounge.alongX ? 0 : side * 1.5),
      z: lounge.z + (lounge.alongX ? side * 1.5 : 0),
      faceX,
      faceZ,
      alongX: lounge.alongX,
    }
  }),
)

export const ASSISTANT_HOME = { x: -7.8, z: HQ.smiWallZ + 1.05 } as const

export const PLANTERS: readonly HQCircle[] = [
  { x: -6.2, z: 31.6, radius: 0.55 },
  { x: 6.2, z: 31.6, radius: 0.55 },
  { x: -27.6, z: 31, radius: 0.55 },
  { x: 27.6, z: 31, radius: 0.55 },
  { x: -10.6, z: -14.4, radius: 0.55 },
  { x: 10.6, z: -14.4, radius: 0.55 },
  { x: -20.6, z: -13.9, radius: 0.55 },
  { x: 20.6, z: -13.9, radius: 0.55 },
  { x: -27.6, z: 8.4, radius: 0.55 },
  { x: 27.6, z: 8.4, radius: 0.55 },
]

function loungeRect(lounge: HQLounge): HQRect {
  const hx = lounge.alongX ? LOUNGE_HALF.long : LOUNGE_HALF.short
  const hz = lounge.alongX ? LOUNGE_HALF.short : LOUNGE_HALF.long
  return { x0: lounge.x - hx, x1: lounge.x + hx, z0: lounge.z - hz, z1: lounge.z + hz }
}

export const UPPER_PLANTERS: readonly HQCircle[] = [
  { x: -15.2, z: -15.2, radius: 0.55 },
  { x: -15.2, z: 15.2, radius: 0.55 },
  { x: 15.2, z: 15.2, radius: 0.55 },
]

const CIRCLES: readonly HQCircle[] = [...VOID_COLUMNS, ...PERIMETER_COLUMNS, ELEVATOR, ...PLANTERS]
const UPPER_CIRCLES: readonly HQCircle[] = [...VOID_COLUMNS, ELEVATOR, ...UPPER_PLANTERS]
const RECTS: readonly HQRect[] = [RECEPTION, WELCOME_WALL, DIRECTORY, ...MEETING_ROOMS, ...LOUNGES.map(loungeRect)]

const WALK_MARGIN = 0.45
const BOUNDS: HQRect = {
  x0: -HQ.glassSide + 0.8,
  x1: HQ.glassSide - 0.8,
  z0: HQ.smiWallZ + 0.6,
  z1: HQ.glassFront - 0.9,
}

export const HQ_PLINTH_LIMIT = INSTALLATION.plinthRadius + WALK_MARGIN

export function hqWalkable(x: number, z: number): boolean {
  if (x < BOUNDS.x0 || x > BOUNDS.x1 || z < BOUNDS.z0 || z > BOUNDS.z1) return false
  if (Math.hypot(x, z) < HQ_PLINTH_LIMIT) return false
  for (const circle of CIRCLES) {
    if (Math.hypot(x - circle.x, z - circle.z) < circle.radius + WALK_MARGIN) return false
  }
  for (const rect of RECTS) {
    if (x > rect.x0 - WALK_MARGIN && x < rect.x1 + WALK_MARGIN && z > rect.z0 - WALK_MARGIN && z < rect.z1 + WALK_MARGIN) {
      return false
    }
  }
  return true
}

const CORRIDOR_LIMIT = HQ.square - HQ.wallThickness - WALK_MARGIN
const RAILING_LIMIT = HQ.voidRadius + 0.05 + WALK_MARGIN

function inRoom(x: number, z: number, level: number): boolean {
  for (const frame of GALLERY_FRAMES) {
    if (frame.level !== level) continue
    const [lx, lz] = worldToGallery(frame, x, z)
    if (lz <= -0.2 && lz >= -ROOM.depth + 0.6 && lx >= frame.left + 0.55 && lx <= frame.right - 0.55) return true
    if (lz > -0.6 && lz < 1.2 && Math.abs(lx) <= ROOM.vestibuleHalfWidth - 0.5) return true
  }
  return false
}

export function hqUpperWalkable(x: number, z: number, level: number): boolean {
  if (inRoom(x, z, level)) return true
  if (Math.abs(x) > CORRIDOR_LIMIT || Math.abs(z) > CORRIDOR_LIMIT) return false
  if (Math.hypot(x, z) < RAILING_LIMIT) return false
  for (const circle of UPPER_CIRCLES) {
    if (Math.hypot(x - circle.x, z - circle.z) < circle.radius + WALK_MARGIN) return false
  }
  return true
}

function rectCircle(rect: HQRect): HQCircle {
  const x = (rect.x0 + rect.x1) / 2
  const z = (rect.z0 + rect.z1) / 2
  return { x, z, radius: Math.hypot(rect.x1 - rect.x0, rect.z1 - rect.z0) / 2, level: 0 }
}

export const HQ_PATH_OBSTACLES: readonly HQCircle[] = [
  ...VOID_COLUMNS,
  ELEVATOR,
  ...PERIMETER_COLUMNS.map((circle) => ({ ...circle, level: 0 })),
  ...PLANTERS.map((circle) => ({ ...circle, level: 0 })),
  { x: 0, z: 0, radius: INSTALLATION.plinthRadius, level: 0 },
  rectCircle(RECEPTION),
  rectCircle(DIRECTORY),
  ...LOUNGES.map((lounge) => rectCircle(loungeRect(lounge))),
  ...MEETING_ROOMS.map(rectCircle),
  ...[6.4, 10, 13.6].map((z) => ({ x: HQ.welcomeWallX, z, radius: 1.85, level: 0 })),
]

export type HQZone = 'exterior' | 'hall' | 'atrium'

export function hqZone(x: number, z: number): HQZone {
  if (Math.abs(x) > HQ.glassSide || z > HQ.glassFront || z < HQ.glassBack) return 'exterior'
  return z > 20.5 ? 'hall' : 'atrium'
}
