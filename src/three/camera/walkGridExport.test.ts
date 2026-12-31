import { describe, expect, it } from 'vitest'
import { decodeWalkGrid, walkableOnGrid } from '../../../shared/walkGrid'
import { sampleWalkGrid } from './walkGridExport'

describe('sampleWalkGrid', () => {
  const ring = (x: number, z: number, level: number) => level === 0 && Math.hypot(x, z) > 2 && Math.hypot(x, z) < 6

  it('reproduces the sampled walkability and crops to the walkable area', () => {
    const grid = sampleWalkGrid(ring, [{ level: 0, floorY: 0 }, { level: 1, floorY: 5 }], { minX: -20, maxX: 20, minZ: -20, maxZ: 20 }, 0.25)
    expect(grid.levels.map((level) => level.level)).toEqual([0])
    const layer = grid.levels[0]
    expect(layer.originX).toBeGreaterThanOrEqual(-6.25)
    expect(layer.columns * grid.cellSize).toBeLessThanOrEqual(12.5)
    const decoded = decodeWalkGrid(grid)
    let mismatches = 0
    for (let x = -7; x <= 7; x += 0.37)
      for (let z = -7; z <= 7; z += 0.41) if (walkableOnGrid(decoded, x, z, 0) !== ring(x, z, 0)) mismatches += 1
    expect(mismatches).toBeLessThan(40)
  })
})
