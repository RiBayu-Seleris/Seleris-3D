import { describe, expect, it } from 'vitest'
import { SYNTHETIC_WORLD } from '../../shared/world/syntheticWorld.ts'
import { loadConfig } from '../src/config.ts'
import { startServer } from '../src/gateway.ts'

const base = SYNTHETIC_WORLD.capacity

describe('boot validation', () => {
  it('refuses to boot with a hard limit below the soft limit', async () => {
    const instance = { ...base.instance, softLimit: 2, hardLimit: 1 }
    await expect(startServer({ world: { ...SYNTHETIC_WORLD, capacity: { ...base, instance } } }))
      .rejects.toThrow('hardLimit must be >= softLimit')
  })

  it('rejects unrecognized capacity basis, numeric strings and unrepresentable intervals', async () => {
    const override = (capacity: unknown) => loadConfig({ CAPACITY_CONFIG_JSON: JSON.stringify(capacity) })
    await expect(override({ ...base, instance: { ...base.instance, basis: 'certified' } })).rejects.toThrow('basis')
    await expect(override({ ...base, interest: { ...base.interest, cellSize: '8' } })).rejects.toThrow('finite numbers')
    await expect(override({ ...base, patchHz: 1e-12 })).rejects.toThrow('timer range')
    await expect(override({ ...base, instance: { ...base.instance, basis: 'load-test' } })).rejects.toThrow('evidence')
  })

  it('refuses to boot an invalid world and accepts a valid capacity override', async () => {
    const world = { ...SYNTHETIC_WORLD, spawn: { ...SYNTHETIC_WORLD.spawn, zoneId: 'service-a' } }
    await expect(startServer({ world })).rejects.toThrow('spawn must be in a public zone')
    const capacity = { ...base, instance: { ...base.instance, softLimit: 5, hardLimit: 6 } }
    expect((await loadConfig({ CAPACITY_CONFIG_JSON: JSON.stringify(capacity) })).capacity).toEqual(capacity)
  })
})
