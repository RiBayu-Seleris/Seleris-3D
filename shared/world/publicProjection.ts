import type { PublicWorld, WorldConfig } from './types.ts'

export function projectPublicWorld(config: WorldConfig): PublicWorld {
  const publicZones = config.zones.filter((zone) => zone.visibility === 'public')
  const visible = new Set(publicZones.map((zone) => zone.id))
  if (!visible.has(config.spawn.zoneId)) throw new Error('spawn zone is not public')
  return {
    schemaVersion: 1,
    worldId: config.worldId,
    revision: config.revision,
    spawnZone: config.spawn.zoneId,
    zones: publicZones.map((zone) => ({
      id: zone.id,
      kind: zone.kind,
      title: { id: zone.title.id, en: zone.title.en },
      level: zone.level,
    })),
    portals: config.portals
      .filter((portal) => visible.has(portal.from) && visible.has(portal.to))
      .map((portal) => ({ id: portal.id, from: portal.from, to: portal.to })),
    seats: config.seats.filter((seat) => visible.has(seat.zoneId)).map((seat) => ({ id: seat.id, zoneId: seat.zoneId })),
    media: {
      proximityVoice: config.media.proximityVoice && config.media.serverEnforcedSubscriptions,
      video: config.media.video && config.media.serverEnforcedSubscriptions,
    },
  }
}
