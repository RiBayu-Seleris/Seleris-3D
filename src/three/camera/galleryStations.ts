import type { GalleryId } from '../../content/galleries'
import type { Vec3 } from '../../lib/math'
import { frameOf, galleryToWorld } from '../architecture/galleries'
import type { LookRange, RoomStationId, SceneCameraConfig } from './SceneCameraConfig'

const ROOM_LOOK: LookRange = { yaw: 0.75, pitchUp: 0.45, pitchDown: 0.28 }

interface SpotSpec {
  readonly spot: string
  readonly position: Vec3
  readonly target: Vec3
  readonly fov: number
}

const SPOTS: Readonly<Record<GalleryId, readonly SpotSpec[]>> = {
  beginning: [
    { spot: 'entry', position: [1.7, 1.75, -1.3], target: [2.2, 2.9, -13], fov: 60 },
    { spot: 'founder', position: [2.8, 1.7, -6.4], target: [2.8, 3.05, -14], fov: 50 },
    { spot: 'founded', position: [1.6, 1.7, -6.6], target: [-5, 3.5, -6.8], fov: 56 },
    { spot: 'vision', position: [3.2, 1.7, -6.8], target: [8.4, 3.3, -6.8], fov: 56 },
  ],
  innovation: [
    { spot: 'entry', position: [0, 1.75, -1.4], target: [0, 3, -10], fov: 60 },
    { spot: 'installation', position: [2.9, 1.6, -3.4], target: [0, 3.3, -7.6], fov: 58 },
    { spot: 'research', position: [-2.4, 1.7, -7.4], target: [-8.4, 3.2, -7.4], fov: 56 },
    { spot: 'technology', position: [0, 1.75, -10.55], target: [0, 3.45, -14], fov: 70 },
    { spot: 'industry', position: [2.4, 1.7, -7.4], target: [8.4, 3.2, -7.4], fov: 56 },
  ],
  milestones: [
    { spot: 'wall', position: [0, 1.75, -5.4], target: [0, 3.3, -14], fov: 58 },
    { spot: 'certificates-left', position: [-1.6, 1.7, -7], target: [-8.4, 2.9, -7], fov: 58 },
    { spot: 'certificates-right', position: [1.6, 1.7, -7], target: [8.4, 2.9, -7], fov: 58 },
  ],
  ecosystem: [
    { spot: 'entry', position: [0, 1.95, -0.9], target: [0, 1.5, -9], fov: 62 },
    { spot: 'products', position: [0, 1.75, -1.8], target: [0, 2.3, -8.5], fov: 60 },
    { spot: 'partners', position: [-1.4, 1.75, -4.6], target: [-8.4, 3.35, -4.6], fov: 62 },
    { spot: 'clients', position: [1.4, 1.75, -4.6], target: [8.4, 3.35, -4.6], fov: 62 },
  ],
  people: [
    { spot: 'entry', position: [0, 1.75, -1.4], target: [0, 2.6, -12], fov: 60 },
    { spot: 'leaders-left', position: [-2.6, 1.7, -7], target: [-8.4, 2.6, -7], fov: 62 },
    { spot: 'leaders-right', position: [2.6, 1.7, -7], target: [8.4, 2.6, -7], fov: 62 },
    { spot: 'moments', position: [0, 1.7, -8], target: [0, 2.7, -14], fov: 60 },
  ],
  future: [
    { spot: 'entry', position: [-1.7, 1.75, -1.2], target: [-1.7, 3.2, -14], fov: 62 },
    { spot: 'vision', position: [-3.4, 1.7, -6.6], target: [-8.4, 3.2, -6.6], fov: 56 },
    { spot: 'roadmap', position: [-1.2, 1.7, -7.1], target: [5, 3.05, -7.1], fov: 64 },
    { spot: 'finale', position: [-1.7, 1.6, -4.2], target: [-1.7, 3.5, -14], fov: 60 },
  ],
}

export function roomStationId(gallery: GalleryId, spot: string): RoomStationId {
  return `${gallery}-${spot}`
}

export function gallerySpots(gallery: GalleryId): readonly string[] {
  return SPOTS[gallery].map((spec) => spec.spot)
}

export function buildRoomStations(): SceneCameraConfig[] {
  const stations: SceneCameraConfig[] = []
  for (const [gallery, specs] of Object.entries(SPOTS) as [GalleryId, readonly SpotSpec[]][]) {
    const frame = frameOf(gallery)
    for (const spec of specs) {
      const position = galleryToWorld(frame, ...spec.position)
      const target = galleryToWorld(frame, ...spec.target)
      stations.push({
        id: roomStationId(gallery, spec.spot),
        zone: 'gallery',
        position,
        target,
        focus: target,
        fov: spec.fov,
        ease: 'power2.inOut',
        speed: 3.8,
        minDuration: 2.2,
        maxDuration: 11,
        look: ROOM_LOOK,
        copy: 'room',
        galleryId: gallery,
        spot: spec.spot,
      })
    }
  }
  return stations
}
