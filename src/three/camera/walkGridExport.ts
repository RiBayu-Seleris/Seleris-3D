import { encodeBits, type WalkGrid, type WalkGridLevel } from '../../../shared/walkGrid'

export interface SampleBounds {
  readonly minX: number
  readonly maxX: number
  readonly minZ: number
  readonly maxZ: number
}

export interface LevelSpec {
  readonly level: number
  readonly floorY: number
}

export type WalkSampler = (x: number, z: number, level: number) => boolean

function sampleLevel(walkable: WalkSampler, spec: LevelSpec, bounds: SampleBounds, cellSize: number): WalkGridLevel | null {
  const columns = Math.ceil((bounds.maxX - bounds.minX) / cellSize)
  const rows = Math.ceil((bounds.maxZ - bounds.minZ) / cellSize)
  let minColumn = columns
  let maxColumn = -1
  let minRow = rows
  let maxRow = -1
  const open = new Uint8Array(columns * rows)
  for (let row = 0; row < rows; row += 1) {
    const z = bounds.minZ + (row + 0.5) * cellSize
    for (let column = 0; column < columns; column += 1) {
      if (!walkable(bounds.minX + (column + 0.5) * cellSize, z, spec.level)) continue
      open[row * columns + column] = 1
      minColumn = Math.min(minColumn, column)
      maxColumn = Math.max(maxColumn, column)
      minRow = Math.min(minRow, row)
      maxRow = Math.max(maxRow, row)
    }
  }
  if (maxColumn < 0) return null
  const width = maxColumn - minColumn + 1
  const height = maxRow - minRow + 1
  const bits = new Uint8Array(Math.ceil((width * height) / 8))
  for (let row = 0; row < height; row += 1)
    for (let column = 0; column < width; column += 1) {
      if (!open[(row + minRow) * columns + column + minColumn]) continue
      const index = row * width + column
      bits[index >> 3] |= 1 << (index & 7)
    }
  return {
    level: spec.level,
    floorY: spec.floorY,
    originX: bounds.minX + minColumn * cellSize,
    originZ: bounds.minZ + minRow * cellSize,
    columns: width,
    rows: height,
    cells: encodeBits(bits),
  }
}

export function sampleWalkGrid(walkable: WalkSampler, levels: readonly LevelSpec[], bounds: SampleBounds, cellSize: number): WalkGrid {
  const sampled = levels.map((spec) => sampleLevel(walkable, spec, bounds, cellSize)).filter((level) => level !== null)
  return { schemaVersion: 1, cellSize, levels: sampled }
}
