import { describe, expect, it } from 'vitest'
import { capacityProblems, capacityState, isCapacityVerified } from '../capacity.ts'
import { projectPublicWorld } from './publicProjection.ts'
import { PROVISIONAL_CAPACITY, SYNTHETIC_WORLD } from './syntheticWorld.ts'
import type { WorldConfig } from './types.ts'
import { validateWorldConfig } from './validate.ts'

const SENTINEL = 'SENTINEL-must-not-leak'

function withHiddenFields(): WorldConfig {
  const leaky = structuredClone(SYNTHETIC_WORLD) as unknown as Record<string, unknown>
  leaky.internalNotes = SENTINEL
  const zones = leaky.zones as Record<string, unknown>[]
  zones[0].staffOnlyHint = SENTINEL
  zones[3].title = { id: SENTINEL, en: SENTINEL }
  ;(leaky.spawn as Record<string, unknown>).secretKey = SENTINEL
  ;(leaky.media as Record<string, unknown>).turnCredential = SENTINEL
  return leaky as unknown as WorldConfig
}

describe('validateWorldConfig', () => {
  it('accepts the synthetic world', () => {
    expect(validateWorldConfig(SYNTHETIC_WORLD)).toEqual({ ok: true, config: SYNTHETIC_WORLD })
  })

  it('rejects broken references, duplicates and non-public spawn', () => {
    const broken = structuredClone(SYNTHETIC_WORLD) as unknown as Record<string, unknown>
    ;(broken.portals as Record<string, unknown>[])[0].to = 'nowhere'
    ;(broken.seats as Record<string, unknown>[])[1].id = 'meeting-a-seat-1'
    ;(broken.spawn as Record<string, unknown>).zoneId = 'service-a'
    const result = validateWorldConfig(broken)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.problems).toContain('portals[0].to references an unknown zone')
    expect(result.problems).toContain('seats[1].id "meeting-a-seat-1" is duplicated')
    expect(result.problems).toContain('spawn must be in a public zone')
  })

  it('refuses media features without server-enforced subscriptions', () => {
    const risky = { ...SYNTHETIC_WORLD, media: { ...SYNTHETIC_WORLD.media, proximityVoice: true } }
    const result = validateWorldConfig(risky)
    expect(result.ok).toBe(false)
  })

  it('refuses recording', () => {
    const recording = { ...SYNTHETIC_WORLD, media: { ...SYNTHETIC_WORLD.media, recording: true } }
    expect(validateWorldConfig(recording).ok).toBe(false)
  })

  it('rejects non-objects', () => {
    expect(validateWorldConfig(null).ok).toBe(false)
    expect(validateWorldConfig([]).ok).toBe(false)
  })
})

describe('projectPublicWorld', () => {
  it('drops internal zones and everything that references them', () => {
    const world = projectPublicWorld(SYNTHETIC_WORLD)
    expect(world.zones.map((zone) => zone.id)).toEqual(['lobby', 'gallery-a', 'meeting-a'])
    expect(world.portals.map((portal) => portal.id)).toEqual(['lobby-to-gallery-a', 'lobby-to-meeting-a'])
    expect(world.seats.map((seat) => seat.id)).toEqual(['meeting-a-seat-1'])
  })

  it('never copies unknown or positional fields', () => {
    const json = JSON.stringify(projectPublicWorld(withHiddenFields()))
    expect(json).not.toContain(SENTINEL)
    for (const forbidden of ['bounds', 'position', 'capacity', 'facing', 'visibility', 'serverEnforced'])
      expect(json).not.toContain(forbidden)
  })

  it('reports media as off unless it is server-enforced', () => {
    const unsafe = { ...SYNTHETIC_WORLD, media: { ...SYNTHETIC_WORLD.media, video: true } }
    expect(projectPublicWorld(unsafe).media).toEqual({ proximityVoice: false, video: false })
  })

  it('fails closed when the spawn zone is internal', () => {
    const hidden = { ...SYNTHETIC_WORLD, spawn: { ...SYNTHETIC_WORLD.spawn, zoneId: 'service-a' } }
    expect(() => projectPublicWorld(hidden)).toThrow()
  })
})

describe('capacity', () => {
  it('treats provisional limits as unverified', () => {
    expect(capacityProblems(PROVISIONAL_CAPACITY)).toEqual([])
    expect(isCapacityVerified(PROVISIONAL_CAPACITY)).toBe(false)
  })

  it('requires load-test evidence that covers the hard limit', () => {
    const claimed = { ...PROVISIONAL_CAPACITY, instance: { ...PROVISIONAL_CAPACITY.instance, basis: 'load-test' as const } }
    expect(capacityProblems(claimed)).toContain('capacity.instance.evidence is required when basis is load-test')
    const thin = {
      ...claimed,
      instance: { ...claimed.instance, evidence: { measuredAt: '2027-01-01', report: 'r.json', clients: 10, hardware: 'x' } },
    }
    expect(capacityProblems(thin)).toContain('capacity.instance.hardLimit exceeds the client count that was load-tested')
  })

  it('moves from open to filling to full', () => {
    expect(capacityState(0, PROVISIONAL_CAPACITY)).toBe('open')
    expect(capacityState(20, PROVISIONAL_CAPACITY)).toBe('filling')
    expect(capacityState(30, PROVISIONAL_CAPACITY)).toBe('full')
  })
})
