import type { GalleryId } from '../../content/galleries'
import type { Vec3 } from '../../lib/math'

export type GalleryStationId = `portal-${GalleryId}`

export type RoomStationId = `${GalleryId}-${string}`

export type SeatStationId = `seat-${number}`

export type StationId =
  | 'exterior-establishing'
  | 'exterior-hero'
  | 'atrium-arrival'
  | 'atrium-welcome'
  | 'atrium-canopy'
  | 'atrium-timeline'
  | 'atrium-map'
  | 'elevator-1'
  | 'elevator-2'
  | 'elevator-3'
  | SeatStationId
  | GalleryStationId
  | RoomStationId

export type Zone = 'exterior' | 'atrium' | 'gallery'

export type StationCopy =
  | 'exterior'
  | 'arrival'
  | 'welcome'
  | 'canopy'
  | 'timeline'
  | 'map'
  | 'floor1'
  | 'floor2'
  | 'floor3'
  | 'seat'
  | 'gallery'
  | 'room'

export interface LookRange {
  readonly yaw: number
  readonly pitchUp: number
  readonly pitchDown: number
}

export interface SceneCameraConfig {
  readonly id: StationId
  readonly zone: Zone
  readonly position: Vec3
  readonly target: Vec3
  readonly focus: Vec3
  readonly fov: number
  readonly ease: string
  readonly speed: number
  readonly minDuration: number
  readonly maxDuration: number
  readonly look: LookRange
  readonly copy: StationCopy
  readonly galleryId?: GalleryId
  readonly spot?: string
  readonly portrait?: {
    readonly position?: Vec3
    readonly target?: Vec3
    readonly fov?: number
  }
}

export interface RouteAnchor {
  readonly position: Vec3
  readonly target: Vec3
  readonly fov: number
}

export interface ScenePlan {
  readonly id: string
  readonly start: StationId
  readonly stop: StationId
  readonly duration: number
  readonly ease: string
  readonly focus: Vec3
}
