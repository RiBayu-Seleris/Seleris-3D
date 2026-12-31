import type { Anchor } from '../../shared/anchors.ts'
import { wrapAngle, type BodyState, type StepConstraint } from '../../shared/movement.ts'
import { constrainOnGrid, type DecodedWalkGrid, type DecodedWalkLevel } from '../../shared/walkGrid.ts'
import type { SpawnPoint, ZoneConfig } from '../../shared/world/types.ts'

type Point = readonly [number, number]

function clampToZone({ bounds: { min, max } }: ZoneConfig, x: number, z: number): Point {
  return [Math.min(max[0], Math.max(min[0], x)), Math.min(max[2], Math.max(min[2], z))]
}

export function zoneSpawn(zone: ZoneConfig, spawn: SpawnPoint, firstAnchor: Anchor | undefined): BodyState {
  if (zone.id === spawn.zoneId) {
    const [x, z] = clampToZone(zone, spawn.position[0], spawn.position[2])
    return { x, z, yaw: wrapAngle(spawn.facing) }
  }
  if (firstAnchor) return { x: firstAnchor.x, z: firstAnchor.z, yaw: firstAnchor.yaw }
  const { min, max } = zone.bounds
  return { x: min[0] / 2 + max[0] / 2, z: min[2] / 2 + max[2] / 2, yaw: 0 }
}

function walkableCell(layer: DecodedWalkLevel, column: number, row: number): boolean {
  if (column < 0 || row < 0 || column >= layer.columns || row >= layer.rows) return false
  const index = row * layer.columns + column
  return (layer.bits[index >> 3] & (1 << (index & 7))) !== 0
}

function walkableSegment(layer: DecodedWalkLevel, cellSize: number, from: Point, to: Point): boolean {
  const startX = (from[0] - layer.originX) / cellSize
  const startZ = (from[1] - layer.originZ) / cellSize
  const endX = (to[0] - layer.originX) / cellSize
  const endZ = (to[1] - layer.originZ) / cellSize
  let column = Math.floor(startX)
  let row = Math.floor(startZ)
  const endColumn = Math.floor(endX)
  const endRow = Math.floor(endZ)
  if (!Number.isSafeInteger(column) || !Number.isSafeInteger(row)
    || endColumn < 0 || endRow < 0 || endColumn >= layer.columns || endRow >= layer.rows) return false
  const stepX = Math.sign(endX - startX)
  const stepZ = Math.sign(endZ - startZ)

  while (column !== endColumn || row !== endRow) {
    const crossX = column === endColumn ? Infinity : (column + (stepX > 0 ? 1 : 0) - startX) / (endX - startX)
    const crossZ = row === endRow ? Infinity : (row + (stepZ > 0 ? 1 : 0) - startZ) / (endZ - startZ)
    if (crossX === crossZ && (!walkableCell(layer, column + stepX, row) || !walkableCell(layer, column, row + stepZ))) {
      return false
    }
    if (crossX <= crossZ) column += stepX
    if (crossZ <= crossX) row += stepZ
    if (!walkableCell(layer, column, row)) return false
  }
  return true
}

export function zoneWalk(zone: ZoneConfig, grid: DecodedWalkGrid | undefined): StepConstraint {
  if (!grid) return (_fromX, _fromZ, toX, toZ) => clampToZone(zone, toX, toZ)
  const layer = grid.levels.get(zone.level)
  if (!layer) throw new Error('zone has no walk grid level')

  return (fromX, fromZ, toX, toZ) => {
    const [gridX, gridZ] = constrainOnGrid(grid, zone.level, fromX, fromZ, toX, toZ)
    const [x, z] = clampToZone(zone, gridX, gridZ)
    const start: Point = [fromX, fromZ]
    const candidates: readonly Point[] = [[x, z], [x, fromZ], [fromX, z]]
    return candidates.find((point) => walkableSegment(layer, grid.cellSize, start, point)) ?? start
  }
}
