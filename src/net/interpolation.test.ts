import { describe, expect, it } from 'vitest'
import { INTERPOLATION_DELAY_MS, SnapshotBuffer, type PeerPose } from './interpolation'

function pose(): PeerPose {
  return { x: 0, y: 0, z: 0, yaw: 0, facing: 0, heading: 0, speed: 0 }
}

describe('SnapshotBuffer', () => {
  it('reports nothing before the first sample', () => {
    expect(new SnapshotBuffer().sample(1000, pose())).toBe(false)
  })

  it('interpolates between samples behind real time', () => {
    const buffer = new SnapshotBuffer()
    buffer.push({ at: 0, x: 0, y: 0, z: 0, yaw: 0, facing: 0 })
    buffer.push({ at: 100, x: 1, y: 0, z: 0, yaw: 0, facing: 0 })
    const out = pose()
    buffer.sample(170, out, 120)
    expect(out.x).toBeCloseTo(0.5)
    expect(out.speed).toBeCloseTo(10)
  })

  it('turns through the short way across the seam', () => {
    const buffer = new SnapshotBuffer()
    buffer.push({ at: 0, x: 0, y: 0, z: 0, yaw: Math.PI - 0.1, facing: 0 })
    buffer.push({ at: 100, x: 0, y: 0, z: 0, yaw: -Math.PI + 0.1, facing: 0 })
    const out = pose()
    buffer.sample(170, out, 120)
    expect(Math.abs(out.yaw)).toBeGreaterThan(Math.PI - 0.11)
  })

  it('interpolates facing independently through the short way', () => {
    const buffer = new SnapshotBuffer()
    buffer.push({ at: 0, x: 0, y: 0, z: 0, yaw: 0, facing: Math.PI - 0.2 })
    buffer.push({ at: 100, x: 0, y: 0, z: 0, yaw: 0, facing: -Math.PI + 0.2 })
    const out = pose()
    buffer.sample(170, out, 120)
    expect(out.yaw).toBe(0)
    expect(Math.abs(out.facing)).toBeGreaterThan(Math.PI - 0.21)
  })

  it('extrapolates briefly then stops when updates dry up', () => {
    const buffer = new SnapshotBuffer()
    buffer.push({ at: 0, x: 0, y: 0, z: 0, yaw: 0, facing: 0 })
    buffer.push({ at: 100, x: 1, y: 0, z: 0, yaw: 0, facing: 0 })
    const out = pose()
    buffer.sample(270, out, 120)
    expect(out.x).toBeCloseTo(1.5)
    buffer.sample(2000, out, 120)
    expect(out.x).toBeCloseTo(3.5)
    expect(out.speed).toBe(0)
  })

  it('ignores out-of-order samples', () => {
    const buffer = new SnapshotBuffer()
    buffer.push({ at: 100, x: 1, y: 0, z: 0, yaw: 0, facing: 0 })
    buffer.push({ at: 50, x: 9, y: 0, z: 0, yaw: 0, facing: 0 })
    expect(buffer.size).toBe(1)
  })

  it('reports the direction of travel between snapshots', () => {
    const buffer = new SnapshotBuffer()
    buffer.push({ at: 0, x: 0, y: 0, z: 0, yaw: 0, facing: 0 })
    buffer.push({ at: 100, x: 1, y: 0, z: 0, yaw: 0, facing: 0 })
    const out = pose()
    buffer.sample(50 + INTERPOLATION_DELAY_MS, out)
    expect(out.heading).toBeCloseTo(Math.PI / 2, 9)
  })
})
