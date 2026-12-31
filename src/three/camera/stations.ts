import { GALLERIES, type GalleryId } from '../../content/galleries'
import { degrees, type Vec3 } from '../../lib/math'
import { IS_HQ } from '../../lib/variant'
import {
  HQ_BASE_STATIONS,
  HQ_ELEVATOR_STATIONS,
  HQ_ENTRANCE_ANCHORS,
  HQ_GUIDED_ROUTE,
  HQ_PORTAL_STATIONS,
  HQ_SEAT_STATIONS,
} from '../hq/stations'
import { ATRIUM, EYE_HEIGHT, GALLERY_SIDES, polar, sideAngle } from '../architecture/plan'
import { buildRoomStations, gallerySpots, roomStationId } from './galleryStations'
import type { GalleryStationId, LookRange, RouteAnchor, SceneCameraConfig, ScenePlan, StationId } from './SceneCameraConfig'

const ATRIUM_LOOK: LookRange = { yaw: 0.6, pitchUp: 0.5, pitchDown: 0.2 }
const EXTERIOR_LOOK: LookRange = { yaw: 0.18, pitchUp: 0.08, pitchDown: 0.06 }

function wallStation(
  id: StationId,
  side: number,
  copy: SceneCameraConfig['copy'],
  distance: number,
  targetHeight: number,
  fov: number,
): SceneCameraConfig {
  const angle = sideAngle(side)
  return {
    id,
    zone: 'atrium',
    position: polar(distance, angle, EYE_HEIGHT),
    target: polar(ATRIUM.inradius, angle, targetHeight),
    focus: polar(ATRIUM.inradius, angle, targetHeight),
    fov,
    ease: 'power2.inOut',
    speed: 4.2,
    minDuration: 2.2,
    maxDuration: 7.5,
    look: ATRIUM_LOOK,
    copy,
  }
}

export function stationForGallery(id: GalleryId): GalleryStationId {
  return `portal-${id}`
}

const galleryStations = GALLERIES.map((gallery, index) => ({
  ...wallStation(stationForGallery(gallery.id), GALLERY_SIDES[index], 'gallery', 6.5, 4.6, 58),
  galleryId: gallery.id,
}))

const museumStations: SceneCameraConfig[] = [
  {
    id: 'exterior-establishing',
    zone: 'exterior',
    position: [70, 30, 128],
    target: [-22, 6, 10],
    focus: [0, 8, 0],
    fov: 30,
    ease: 'sine.inOut',
    speed: 9,
    minDuration: 3,
    maxDuration: 14,
    look: EXTERIOR_LOOK,
    copy: 'exterior',
  },
  {
    id: 'exterior-hero',
    zone: 'exterior',
    position: [30, 6.2, 82],
    target: [-19, 8.2, 18],
    focus: [0, 9, 34],
    fov: 38,
    ease: 'sine.inOut',
    speed: 7,
    minDuration: 3,
    maxDuration: 14,
    look: EXTERIOR_LOOK,
    copy: 'exterior',
  },
  {
    id: 'atrium-arrival',
    zone: 'atrium',
    position: [0, 1.9, 12.4],
    target: [0, 5.1, -3],
    focus: [0, 7.5, 0],
    fov: 58,
    ease: 'power2.inOut',
    speed: 4.4,
    minDuration: 2.2,
    maxDuration: 8,
    look: ATRIUM_LOOK,
    copy: 'arrival',
  },
  {
    id: 'atrium-canopy',
    zone: 'atrium',
    position: polar(10.6, degrees(158), 1.55),
    target: [0, 8.6, 0],
    focus: [0, 8, 0],
    fov: 62,
    ease: 'power2.inOut',
    speed: 3.8,
    minDuration: 2.4,
    maxDuration: 7.5,
    look: { yaw: 0.7, pitchUp: 0.45, pitchDown: 0.35 },
    copy: 'canopy',
  },
  wallStation('atrium-welcome', 0, 'welcome', 6.4, 4.4, 56),
  wallStation('atrium-timeline', 2, 'timeline', 6.6, 4.5, 56),
  wallStation('atrium-map', 10, 'map', 6.6, 4.4, 56),
]

const baseStations: readonly SceneCameraConfig[] = IS_HQ
  ? [...HQ_BASE_STATIONS, ...HQ_ELEVATOR_STATIONS, ...HQ_PORTAL_STATIONS, ...HQ_SEAT_STATIONS]
  : [...museumStations, ...galleryStations]

export const STATIONS: Readonly<Record<StationId, SceneCameraConfig>> = Object.fromEntries(
  [...baseStations, ...buildRoomStations()].map((station) => [station.id, station]),
) as Record<StationId, SceneCameraConfig>

export const ENTRANCE_ANCHORS: readonly RouteAnchor[] = IS_HQ
  ? HQ_ENTRANCE_ANCHORS
  : [
      { position: [0, 2.3, 56], target: [0, 4.4, 34], fov: 46 },
      { position: [0, 1.95, 38.2], target: [0, 2.7, 18], fov: 52 },
      { position: [0, 1.85, 27], target: [0, 2.9, 8], fov: 55 },
      { position: [0, 1.9, 17.4], target: [0, 4.2, 0], fov: 57 },
    ]

export function galleryEntry(id: GalleryId): StationId {
  const spots = gallerySpots(id)
  return roomStationId(id, spots.includes('entry') ? 'entry' : spots[0])
}

export const GUIDED_ROUTE: readonly StationId[] = IS_HQ
  ? HQ_GUIDED_ROUTE
  : [
      'atrium-arrival',
      'atrium-welcome',
      'atrium-canopy',
      ...GALLERIES.flatMap((gallery) => gallerySpots(gallery.id).map((spot) => roomStationId(gallery.id, spot))),
    ]

export const SCENES: readonly ScenePlan[] = [
  {
    id: 'arrival',
    start: 'exterior-establishing',
    stop: 'atrium-arrival',
    duration: 12,
    ease: 'power2.inOut',
    focus: [0, 9, 34],
  },
  {
    id: 'atrium',
    start: 'atrium-arrival',
    stop: 'atrium-arrival',
    duration: 3,
    ease: 'power2.inOut',
    focus: [0, 7.5, 0],
  },
]

export const INTRO_DRIFT = {
  from: 'exterior-establishing' as StationId,
  to: 'exterior-hero' as StationId,
  duration: 13,
  ease: 'sine.inOut',
}

export function stationTargetDistance(station: SceneCameraConfig): number {
  const [px, py, pz] = station.position
  const [tx, ty, tz] = station.target
  return Math.hypot(tx - px, ty - py, tz - pz)
}

export function isGalleryStation(id: StationId): id is GalleryStationId {
  return id.startsWith('portal-')
}

export function vec(value: Vec3): [number, number, number] {
  return [value[0], value[1], value[2]]
}
