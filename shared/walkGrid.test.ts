import { describe, expect, it } from 'vitest'
import { constrainOnGrid, decodeBits, decodeWalkGrid, encodeBits, walkableOnGrid, type WalkGrid } from './walkGrid.ts'

function gridFrom(rows: string[]): WalkGrid {
  const columns = rows[0].length
  const bits = new Uint8Array(Math.ceil((columns * rows.length) / 8))
  rows.forEach((line, row) =>
    [...line].forEach((cell, column) => {
      const index = row * columns + column
      if (cell === '.') bits[index >> 3] |= 1 << (index & 7)
    }),
  )
  return {
    schemaVersion: 1,
    cellSize: 1,
    levels: [{ level: 0, floorY: 0, originX: 0, originZ: 0, columns, rows: rows.length, cells: encodeBits(bits) }],
  }
}

const room = decodeWalkGrid(gridFrom(['#####', '#...#', '#.#.#', '#...#', '#####']))

describe('walk grid', () => {
  it('round-trips bit data of any length', () => {
    for (const length of [1, 2, 3, 4, 5, 31]) {
      const bits = Uint8Array.from({ length }, (_, index) => (index * 37 + 11) & 255)
      expect(decodeBits(encodeBits(bits), length)).toEqual(bits)
    }
  })

  it('answers walkability per cell and level', () => {
    expect(walkableOnGrid(room, 1.5, 1.5, 0)).toBe(true)
    expect(walkableOnGrid(room, 2.5, 2.5, 0)).toBe(false)
    expect(walkableOnGrid(room, 1.5, 1.5, 1)).toBe(false)
    expect(walkableOnGrid(room, -1, 1.5, 0)).toBe(false)
  })

  it('slides along walls and stops at corners', () => {
    expect(constrainOnGrid(room, 0, 1.5, 1.5, 1.5, 0.5)).toEqual([1.5, 1.5])
    expect(constrainOnGrid(room, 0, 1.5, 1.5, 2.5, 0.8)).toEqual([2.5, 1.5])
    expect(constrainOnGrid(room, 0, 1.5, 1.5, 1.5, 2.5)).toEqual([1.5, 2.5])
  })
})
