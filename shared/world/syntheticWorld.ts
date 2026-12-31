import type { CapacityConfig } from '../capacity.ts'
import type { WorldConfig } from './types.ts'

export const PROVISIONAL_CAPACITY: CapacityConfig = {
  instance: { softLimit: 24, hardLimit: 30, basis: 'provisional' },
  interest: { cellSize: 8, viewRadius: 24, maxVisiblePeers: 24 },
  allocation: { scaleOutRatio: 0.8, drainAfterMs: 60_000, reconnectGraceMs: 20_000 },
  tickHz: 20,
  patchHz: 10,
}

export const SYNTHETIC_WORLD: WorldConfig = {
  schemaVersion: 1,
  worldId: 'synthetic-world',
  revision: 1,
  spawn: { zoneId: 'lobby', position: [0, 0, 4], facing: 0 },
  zones: [
    {
      id: 'lobby',
      kind: 'lobby',
      visibility: 'public',
      title: { id: 'Lobi', en: 'Lobby' },
      level: 0,
      bounds: { min: [-10, 0, -10], max: [10, 6, 10] },
    },
    {
      id: 'gallery-a',
      kind: 'gallery',
      visibility: 'public',
      title: { id: 'Galeri A', en: 'Gallery A' },
      level: 0,
      bounds: { min: [10, 0, -10], max: [30, 6, 10] },
    },
    {
      id: 'meeting-a',
      kind: 'meeting',
      visibility: 'public',
      title: { id: 'Ruang Temu A', en: 'Meeting Room A' },
      level: 1,
      bounds: { min: [-10, 6, -10], max: [10, 12, 10] },
    },
    {
      id: 'service-a',
      kind: 'service',
      visibility: 'internal',
      title: { id: 'Area Servis', en: 'Service Area' },
      level: 0,
      bounds: { min: [-30, 0, -10], max: [-10, 6, 10] },
    },
  ],
  portals: [
    { id: 'lobby-to-gallery-a', from: 'lobby', to: 'gallery-a', position: [10, 0, 0] },
    { id: 'lobby-to-meeting-a', from: 'lobby', to: 'meeting-a', position: [0, 0, -9] },
    { id: 'lobby-to-service-a', from: 'lobby', to: 'service-a', position: [-10, 0, 0] },
  ],
  seats: [
    { id: 'meeting-a-seat-1', zoneId: 'meeting-a', position: [1, 6, 0], facing: 0 },
    { id: 'service-a-seat-1', zoneId: 'service-a', position: [-20, 0, 0], facing: 0 },
  ],
  media: { proximityVoice: false, video: false, recording: false, serverEnforcedSubscriptions: false },
  capacity: PROVISIONAL_CAPACITY,
}
