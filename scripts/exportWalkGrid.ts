import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { PROVISIONAL_CAPACITY } from '../shared/world/syntheticWorld'
import type { WorldConfig, ZoneConfig } from '../shared/world/types'
import { validateWorldConfig } from '../shared/world/validate'
import { isWalkable } from '../src/three/camera/walkArea'
import { sampleWalkGrid } from '../src/three/camera/walkGridExport'
import type { AnchorSet } from '../shared/anchors'
import { decodeWalkGrid, walkableOnGrid } from '../shared/walkGrid'
import { STATIONS } from '../src/three/camera/stations'
import { walkLevel } from '../src/three/camera/walkArea'
import { HQ_LEVEL_TOPS } from '../src/three/hq/plan'

const CELL_SIZE = 0.25
const REACH = 150
const OUTPUT = resolve(import.meta.dirname, '..', 'world.local')

const grid = sampleWalkGrid(
  isWalkable,
  HQ_LEVEL_TOPS.map((floorY, level) => ({ level, floorY })),
  { minX: -REACH, maxX: REACH, minZ: -REACH, maxZ: REACH },
  CELL_SIZE,
)

for (const level of grid.levels) {
  const touches =
    level.originX <= -REACH || level.originZ <= -REACH ||
    level.originX + level.columns * CELL_SIZE >= REACH || level.originZ + level.rows * CELL_SIZE >= REACH
  if (touches) throw new Error(`walkable area on level ${level.level} reaches the sampling edge`)
}

const titles = [
  { id: 'Lobi', en: 'Lobby' },
  { id: 'Lantai 1', en: 'Level 1' },
  { id: 'Lantai 2', en: 'Level 2' },
]

const zones: ZoneConfig[] = grid.levels.map((level) => ({
  id: `level-${level.level}`,
  kind: level.level === 0 ? 'lobby' : 'gallery',
  visibility: 'public',
  title: titles[level.level] ?? { id: `Lantai ${level.level}`, en: `Level ${level.level}` },
  level: level.level,
  bounds: {
    min: [level.originX, level.floorY, level.originZ],
    max: [level.originX + level.columns * CELL_SIZE, level.floorY + 8, level.originZ + level.rows * CELL_SIZE],
  },
}))

const world: WorldConfig = {
  schemaVersion: 1,
  worldId: 'seleris-hq-local',
  revision: 1,
  spawn: { zoneId: 'level-0', position: [0, 0, 16.2], facing: 0 },
  zones,
  portals: zones.slice(1).map((zone) => ({ id: `lift-to-${zone.id}`, from: 'level-0', to: zone.id, position: [0, 0, 0] })),
  seats: [],
  media: { proximityVoice: false, video: false, recording: false, serverEnforcedSubscriptions: false },
  capacity: PROVISIONAL_CAPACITY,
}

const checked = validateWorldConfig(world)
if (!checked.ok) throw new Error(checked.problems.join('\n'))

const decoded = decodeWalkGrid(grid)
const anchorSet: AnchorSet = {
  schemaVersion: 1,
  anchors: Object.values(STATIONS)
    .filter((station) => !station.id.startsWith('exterior'))
    .map((station) => {
      const level = walkLevel(station.position[1])
      return {
        id: station.id,
        zoneId: `level-${level}`,
        x: station.position[0],
        z: station.position[2],
        yaw: Math.atan2(station.target[0] - station.position[0], -(station.target[2] - station.position[2])),
        walkable: walkableOnGrid(decoded, station.position[0], station.position[2], level),
      }
    })
    .filter((anchor) => anchor.walkable)
    .map(({ walkable: _walkable, ...anchor }) => anchor),
}

mkdirSync(OUTPUT, { recursive: true })
writeFileSync(resolve(OUTPUT, 'anchors.json'), JSON.stringify(anchorSet, null, 2))
writeFileSync(resolve(OUTPUT, 'walk-grid.json'), JSON.stringify(grid))
writeFileSync(resolve(OUTPUT, 'world.json'), JSON.stringify(world, null, 2))
console.log(`anchors: ${anchorSet.anchors.length} of ${Object.keys(STATIONS).length} stations`)
console.log(`walk grid: ${grid.levels.map((level) => `level ${level.level} ${level.columns}x${level.rows}`).join(', ')}`)
