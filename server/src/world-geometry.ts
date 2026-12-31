import type { Anchor } from '../../shared/anchors.ts'
import { decodeWalkGrid, walkableOnGrid, type DecodedWalkGrid, type WalkGridLevel } from '../../shared/walkGrid.ts'
import type { WorldConfig } from '../../shared/world/types.ts'
import { objectValue, readJsonConfig } from './config.ts'

export interface WorldGeometry {
  walkGrid?: DecodedWalkGrid
  anchorsByZone: ReadonlyMap<string, ReadonlyMap<string, Anchor>>
  invalidAnchors: number
}

const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function positiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function gridLevel(input: unknown, cellSize: number): WalkGridLevel {
  const { level, floorY, originX, originZ, columns, rows, cells } = objectValue(input) ?? {}
  if (typeof level !== 'number' || !Number.isSafeInteger(level) || !finite(floorY) || !finite(originX) || !finite(originZ)
    || !positiveInteger(columns) || !positiveInteger(rows) || typeof cells !== 'string') {
    throw new Error('WALK_GRID_PATH contains an invalid level')
  }
  const cellCount = columns * rows
  const maxX = originX + columns * cellSize
  const maxZ = originZ + rows * cellSize
  if (cellCount > 2 ** 31 || !Number.isFinite(maxX) || !Number.isFinite(maxZ) || maxX <= originX || maxZ <= originZ) {
    throw new Error('WALK_GRID_PATH contains unsupported grid dimensions')
  }
  const byteLength = Math.ceil(cellCount / 8)
  if (cells.length !== Math.ceil(byteLength / 3) * 4) throw new Error('WALK_GRID_PATH contains an invalid cell bitset')
  const decoded = Buffer.from(cells, 'base64')
  if (decoded.length !== byteLength || decoded.toString('base64') !== cells) {
    throw new Error('WALK_GRID_PATH contains an invalid cell bitset')
  }
  return { level, floorY, originX, originZ, columns, rows, cells }
}

function parseWalkGrid(input: unknown, world: WorldConfig): DecodedWalkGrid {
  const { schemaVersion, cellSize, levels } = objectValue(input) ?? {}
  if (schemaVersion !== 1 || !finite(cellSize) || cellSize <= 0 || !Array.isArray(levels) || levels.length === 0) {
    throw new Error('WALK_GRID_PATH must contain a version 1 walk grid')
  }
  const layers = levels.map((level: unknown) => gridLevel(level, cellSize))
  const floorNumbers = new Set(layers.map(({ level }) => level))
  if (floorNumbers.size !== layers.length) throw new Error('WALK_GRID_PATH contains duplicate levels')
  if (world.zones.some(({ visibility, level }) => visibility === 'public' && !floorNumbers.has(level))) {
    throw new Error('WALK_GRID_PATH must cover every public zone level')
  }
  return decodeWalkGrid({ schemaVersion, cellSize, levels: layers })
}

function parseAnchors(input: unknown, world: WorldConfig, walkGrid?: DecodedWalkGrid) {
  const { schemaVersion, anchors } = objectValue(input) ?? {}
  if (schemaVersion !== 1 || !Array.isArray(anchors)) {
    throw new Error('ANCHORS_PATH must contain a version 1 anchor set')
  }
  const zones = new Map(world.zones.map((zone) => [zone.id, zone]))
  const ids = new Set<string>()
  const anchorsByZone = new Map<string, Map<string, Anchor>>()
  for (const raw of anchors as unknown[]) {
    const { id, zoneId, x, z, yaw } = objectValue(raw) ?? {}
    if (typeof id !== 'string' || !ID_PATTERN.test(id) || ids.has(id) || typeof zoneId !== 'string'
      || !finite(x) || !finite(z) || !finite(yaw)) continue
    const zone = zones.get(zoneId)
    if (!zone) continue
    const { min, max } = zone.bounds
    if (x < min[0] || x > max[0] || z < min[2] || z > max[2]) continue
    if (walkGrid && !walkableOnGrid(walkGrid, x, z, zone.level)) continue

    let zoneAnchors = anchorsByZone.get(zoneId)
    if (!zoneAnchors) anchorsByZone.set(zoneId, zoneAnchors = new Map())
    zoneAnchors.set(id, { id, zoneId, x, z, yaw })
    ids.add(id)
  }
  return { anchorsByZone, invalidAnchors: anchors.length - ids.size }
}

export async function loadWorldGeometry(world: WorldConfig, env: NodeJS.ProcessEnv): Promise<WorldGeometry> {
  const [grid, anchors] = await Promise.all([
    env.WALK_GRID_PATH === undefined ? undefined : readJsonConfig(env.WALK_GRID_PATH, 'WALK_GRID_PATH'),
    env.ANCHORS_PATH === undefined ? undefined : readJsonConfig(env.ANCHORS_PATH, 'ANCHORS_PATH'),
  ])
  const walkGrid = grid === undefined ? undefined : parseWalkGrid(grid, world)
  const validated = anchors === undefined ? { anchorsByZone: new Map(), invalidAnchors: 0 } : parseAnchors(anchors, world, walkGrid)
  return { walkGrid, ...validated }
}
