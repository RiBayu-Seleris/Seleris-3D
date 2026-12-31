import { describe, expect, it } from 'vitest'
import type { CapacityConfig } from '../../shared/capacity.ts'
import { PROVISIONAL_CAPACITY } from '../../shared/world/syntheticWorld.ts'
import { Allocator } from '../src/allocator.ts'

const config: CapacityConfig = {
  ...PROVISIONAL_CAPACITY,
  instance: { softLimit: 4, hardLimit: 5, basis: 'provisional' },
  allocation: { scaleOutRatio: 0.75, drainAfterMs: 100, reconnectGraceMs: 50 },
}

function instance(id: string, key: string, count: number) {
  return { id, key, count, occupancy() { return this.count } }
}

describe('Allocator', () => {
  it('selects the least-loaded open instance in the requested zone', () => {
    const allocator = new Allocator(config)
    const sparse = instance('sparse', 'lobby', 1)
    for (const room of [
      instance('busier', 'lobby', 2), sparse, instance('filling', 'lobby', 3),
      instance('full', 'lobby', 5), instance('elsewhere', 'gallery', 0),
    ]) allocator.add(room, 0)
    expect(allocator.leastLoadedOpen('lobby', 0)).toBe(sparse)
    sparse.count = 3
    expect(allocator.leastLoadedOpen('lobby', 1)?.id).toBe('busier')
  })

  it('requests a new instance when the zone has only filling and full instances', () => {
    const allocator = new Allocator(config)
    allocator.add(instance('a', 'lobby', 3), 0)
    allocator.add(instance('b', 'lobby', 5), 0)
    expect(allocator.leastLoadedOpen('lobby', 0)).toBeUndefined()
  })

  it('drains only after a continuous empty interval and removes the instance from allocation', () => {
    const allocator = new Allocator(config)
    const room = instance('a', 'lobby', 0)
    allocator.add(room, 0)
    room.count = 1
    allocator.touch(room.id, 75)
    expect(allocator.drain(200)).toEqual([])
    room.count = 0
    allocator.touch(room.id, 220)
    expect(allocator.drain(319)).toEqual([])
    expect(allocator.drain(320)).toEqual([room])
    expect(allocator.get(room.id)).toBeUndefined()
  })
})
