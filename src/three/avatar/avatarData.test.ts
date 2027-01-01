import { describe, expect, it } from 'vitest'
import { readClipMeta, sampleCurve } from './clipMeta'
import { CHARACTERS, characterById, characterFor } from './roster'

const VALID = {
  legLength: 0.8,
  speeds: { walk: 1.4, walkFast: 2, run: 3, sprint: 5.6 },
  cycles: { walk: 1, walkFast: 0.9, run: 0.8, sprint: 0.6 },
  turns: {
    turnLeft: { angle: 1.57, duration: 2, curve: [0, 0.5, 1.57] },
    turnRight: { angle: -1.57, duration: 2, curve: [0, -0.5, -1.57] },
  },
}

describe('characterFor', () => {
  it('gives the same character for the same guest name on every client', () => {
    expect(characterFor('Tamu 4821')).toBe(characterFor('Tamu 4821'))
  })

  it('spreads guests over every character', () => {
    const seen = new Set(Array.from({ length: 200 }, (_, index) => characterFor(`Guest ${1000 + index}`).id))
    expect(seen.size).toBe(CHARACTERS.length)
  })

  it('finds characters by id and serves assets from the avatars folder', () => {
    expect(characterById('male-shirt')?.clips).toBe('male')
    expect(characterById('nobody')).toBeUndefined()
    for (const character of CHARACTERS) expect(character.model).toMatch(/\/avatars\/business-(male|female)-\d+\.glb$/)
  })
})

describe('readClipMeta', () => {
  it('accepts the exported shape and sorts gaits by speed', () => {
    const meta = readClipMeta(VALID)
    expect(meta?.gaits.map((gait) => gait.name)).toEqual(['walk', 'walkFast', 'run', 'sprint'])
  })

  it('rejects missing, non-finite or mirrored data', () => {
    expect(readClipMeta(null)).toBeNull()
    expect(readClipMeta({ ...VALID, legLength: 0 })).toBeNull()
    expect(readClipMeta({ ...VALID, speeds: { ...VALID.speeds, run: Number.NaN } })).toBeNull()
    expect(readClipMeta({ ...VALID, turns: { turnLeft: VALID.turns.turnRight, turnRight: VALID.turns.turnLeft } })).toBeNull()
    expect(readClipMeta({ ...VALID, turns: { ...VALID.turns, turnLeft: { angle: 1.57, duration: 2, curve: ['x', 1] } } })).toBeNull()
  })

  it('samples a turn curve with clamping and interpolation', () => {
    const turn = readClipMeta(VALID)!.turnLeft
    expect(sampleCurve(turn, -1)).toBe(0)
    expect(sampleCurve(turn, 0.5)).toBeCloseTo(0.25)
    expect(sampleCurve(turn, 99)).toBeCloseTo(1.57)
  })
})
