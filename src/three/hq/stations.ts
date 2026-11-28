import { degrees, type Vec3 } from '../../lib/math'
import { GALLERY_FRAMES, galleryToWorld } from '../architecture/galleries'
import { polar } from '../architecture/plan'
import { gallerySpots, roomStationId } from '../camera/galleryStations'
import type { LookRange, RouteAnchor, SceneCameraConfig, SeatStationId, StationId } from '../camera/SceneCameraConfig'
import { DIRECTORY, ELEVATOR, SEATS, WELCOME_WALL } from './layout'
import { ELEVATOR_DOOR_ANGLE, HQ, levelBase } from './plan'

const LOBBY_LOOK: LookRange = { yaw: 0.6, pitchUp: 0.5, pitchDown: 0.2 }
const EXTERIOR_LOOK: LookRange = { yaw: 0.18, pitchUp: 0.08, pitchDown: 0.06 }

const lobby = {
  zone: 'atrium',
  ease: 'power2.inOut',
  speed: 4.2,
  minDuration: 2.2,
  maxDuration: 8,
  look: LOBBY_LOOK,
} as const

const exterior = {
  zone: 'exterior',
  ease: 'sine.inOut',
  minDuration: 3,
  maxDuration: 14,
  look: EXTERIOR_LOOK,
  copy: 'exterior',
} as const

export const HQ_BASE_STATIONS: readonly SceneCameraConfig[] = [
  {
    ...exterior,
    id: 'exterior-establishing',
    position: [92, 42, 166],
    target: [14, 24, 76],
    focus: [0, 10, 5],
    fov: 30,
    speed: 9,
    portrait: { target: [0, -44, 4] },
  },
  {
    ...exterior,
    id: 'exterior-hero',
    position: [46, 7, 112],
    target: [-8.2, 13, 40.1],
    focus: [0, 10, 35],
    fov: 42,
    speed: 7,
    portrait: { target: [0, -13.8, 34] },
  },
  {
    ...lobby,
    id: 'atrium-arrival',
    position: [0, 1.8, 16.2],
    target: [0, 9.4, -4],
    focus: [0, 8, 0],
    fov: 64,
    copy: 'arrival',
  },
  {
    ...lobby,
    id: 'atrium-welcome',
    position: [0, 1.7, -7.2],
    target: [0, 3.9, HQ.smiWallZ],
    focus: [0, 3.9, HQ.smiWallZ],
    fov: 54,
    copy: 'welcome',
  },
  {
    ...lobby,
    id: 'atrium-canopy',
    position: polar(12.2, degrees(158), 1.55),
    target: [0, HQ.canopyCenter + 0.2, 0],
    focus: [0, HQ.canopyCenter, 0],
    fov: 70,
    look: { yaw: 0.7, pitchUp: 0.45, pitchDown: 0.35 },
    copy: 'canopy',
  },
  {
    ...lobby,
    id: 'atrium-timeline',
    position: [WELCOME_WALL.x1 + 6.2, 1.7, 10],
    target: [WELCOME_WALL.x1, 3.2, 10],
    focus: [WELCOME_WALL.x1, 3.2, 10],
    fov: 54,
    copy: 'timeline',
  },
  {
    ...lobby,
    id: 'atrium-map',
    position: [(DIRECTORY.x0 + DIRECTORY.x1) / 2, 1.7, DIRECTORY.z1 + 4.4],
    target: [(DIRECTORY.x0 + DIRECTORY.x1) / 2, 1.3, DIRECTORY.z1],
    focus: [(DIRECTORY.x0 + DIRECTORY.x1) / 2, 1.3, DIRECTORY.z1],
    fov: 50,
    copy: 'map',
  },
]

export const HQ_ENTRANCE_ANCHORS: readonly RouteAnchor[] = [
  { position: [0, 2.4, 60], target: [0, 5, 34], fov: 48 },
  { position: [0, 1.95, 40.5], target: [0, 3.2, 20], fov: 54 },
  { position: [0, 1.85, 29.5], target: [0, 4.6, 8], fov: 58 },
]

export const HQ_ATRIUM_GATE: RouteAnchor = { position: [0, 1.82, 21.5], target: [0, 7.4, 0], fov: 62 }

export function elevatorLanding(distance: number, level: number, height = 1.75): Vec3 {
  const [dx, , dz] = polar(distance, ELEVATOR_DOOR_ANGLE)
  return [ELEVATOR.x + dx, levelBase(level) + height, ELEVATOR.z + dz]
}

const ELEVATOR_IDS = ['elevator-1', 'elevator-2', 'elevator-3'] as const
const FLOOR_COPY = ['floor1', 'floor2', 'floor3'] as const

export function elevatorStation(level: number): StationId {
  return ELEVATOR_IDS[Math.min(Math.max(level, 0), 2)]
}

export function elevatorLevel(station: StationId): number {
  return ELEVATOR_IDS.indexOf(station as (typeof ELEVATOR_IDS)[number])
}

export const HQ_ELEVATOR_STATIONS: readonly SceneCameraConfig[] = [0, 1, 2].map((level) => {
  const base = levelBase(level)
  const target: Vec3 = [0, base + (level === 0 ? 5.2 : 2.8), 0]
  return {
    ...lobby,
    id: ELEVATOR_IDS[level],
    position: elevatorLanding(3.3, level, 1.7),
    target,
    focus: target,
    fov: 62,
    copy: FLOOR_COPY[level],
  }
})

export const HQ_PORTAL_STATIONS: readonly SceneCameraConfig[] = GALLERY_FRAMES.map((frame) => ({
  ...lobby,
  id: `portal-${frame.id}`,
  position: galleryToWorld(frame, 0, 1.7, 3.3),
  target: galleryToWorld(frame, 0, 2.5, -1.5),
  focus: galleryToWorld(frame, 0, 2.5, 0),
  fov: 60,
  copy: 'gallery',
  galleryId: frame.id,
}))

function tour(level: number): StationId[] {
  return GALLERY_FRAMES.filter((frame) => frame.level === level).flatMap((frame) =>
    gallerySpots(frame.id).map((spot) => roomStationId(frame.id, spot)),
  )
}

export const HQ_GUIDED_ROUTE: readonly StationId[] = [
  'atrium-arrival',
  'atrium-welcome',
  'atrium-canopy',
  'elevator-2',
  ...tour(1),
  'elevator-3',
  ...tour(2),
]

export const SEAT_EYE = 1.18

export const HQ_SEAT_STATIONS: readonly SceneCameraConfig[] = SEATS.map((seat) => {
  const position: Vec3 = [seat.x - seat.faceX * 0.12, SEAT_EYE, seat.z - seat.faceZ * 0.12]
  const target: Vec3 = [seat.x + seat.faceX * 8, 2.4, seat.z + seat.faceZ * 8]
  return {
    ...lobby,
    id: seat.id as SeatStationId,
    position,
    target,
    focus: target,
    fov: 64,
    speed: 3.4,
    look: { yaw: Math.PI, pitchUp: 0.75, pitchDown: 0.45 },
    copy: 'seat',
  }
})

export function isSeat(station: StationId): boolean {
  return station.startsWith('seat-')
}
