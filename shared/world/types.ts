import type { CapacityConfig } from '../capacity.ts'

export type Vec3 = readonly [number, number, number]
export type Visibility = 'public' | 'internal'
export type ZoneKind = 'lobby' | 'gallery' | 'meeting' | 'service'

export interface LocalizedText {
  readonly id: string
  readonly en: string
}

export interface Bounds {
  readonly min: Vec3
  readonly max: Vec3
}

export interface ZoneConfig {
  readonly id: string
  readonly kind: ZoneKind
  readonly visibility: Visibility
  readonly title: LocalizedText
  readonly level: number
  readonly bounds: Bounds
}

export interface PortalConfig {
  readonly id: string
  readonly from: string
  readonly to: string
  readonly position: Vec3
}

export interface SeatConfig {
  readonly id: string
  readonly zoneId: string
  readonly position: Vec3
  readonly facing: number
}

export interface MediaPolicy {
  readonly proximityVoice: boolean
  readonly video: boolean
  readonly recording: false
  readonly serverEnforcedSubscriptions: boolean
}

export interface SpawnPoint {
  readonly zoneId: string
  readonly position: Vec3
  readonly facing: number
}

export interface WorldConfig {
  readonly schemaVersion: 1
  readonly worldId: string
  readonly revision: number
  readonly spawn: SpawnPoint
  readonly zones: readonly ZoneConfig[]
  readonly portals: readonly PortalConfig[]
  readonly seats: readonly SeatConfig[]
  readonly media: MediaPolicy
  readonly capacity: CapacityConfig
}

export interface PublicZone {
  readonly id: string
  readonly kind: ZoneKind
  readonly title: LocalizedText
  readonly level: number
}

export interface PublicPortal {
  readonly id: string
  readonly from: string
  readonly to: string
}

export interface PublicSeat {
  readonly id: string
  readonly zoneId: string
}

export interface PublicMedia {
  readonly proximityVoice: boolean
  readonly video: boolean
}

export interface PublicWorld {
  readonly schemaVersion: 1
  readonly worldId: string
  readonly revision: number
  readonly spawnZone: string
  readonly zones: readonly PublicZone[]
  readonly portals: readonly PublicPortal[]
  readonly seats: readonly PublicSeat[]
  readonly media: PublicMedia
}
