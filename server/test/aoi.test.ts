import { describe, expect, it } from 'vitest'
import { SpatialGrid } from '../src/aoi.ts'

describe('SpatialGrid', () => {
  it('returns the closest peers inside the circular radius, up to the peer limit', () => {
    const grid = new SpatialGrid(2)
    const origin = { x: -0.5, z: -0.5 }
    grid.set('self', origin)
    grid.set('closest', { x: -0.5, z: 0 })
    grid.set('east', { x: 1.5, z: -0.5 })
    grid.set('west', { x: -2.5, z: -0.5 })
    grid.set('corner', { x: 1.5, z: 1.5 })
    grid.set('far', { x: 20, z: 20 })
    expect(grid.nearest('self', origin, 2, 2)).toEqual(['closest', 'east'])
    expect(grid.nearest('self', origin, 2, 10)).toEqual(['closest', 'east', 'west'])
  })

  it('moves peers between cells, updates peers within a cell and removes empty cells', () => {
    const grid = new SpatialGrid(1)
    const origin = { x: 0, z: 0 }
    grid.set('peer', { x: 0.5, z: 0 })
    expect(grid.nearest('self', origin, 1, 10)).toEqual(['peer'])
    grid.set('peer', { x: -4, z: 0 })
    expect(grid.nearest('self', origin, 1, 10)).toEqual([])
    grid.set('peer', { x: 0.9, z: 0.9 })
    expect(grid.nearest('self', origin, 1, 10)).toEqual([])
    grid.set('peer', { x: 0.1, z: 0.1 })
    expect(grid.nearest('self', origin, 1, 10)).toEqual(['peer'])
    grid.delete('peer')
    expect(grid.nearest('self', origin, 1, 10)).toEqual([])
  })
})
