import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { EYE_HEIGHT } from '../architecture/plan'
import { THIRD_PERSON, ThirdPersonRig, clearDistance, type WalkableTest } from './thirdPerson'

const openFloor: WalkableTest = () => true
const wallBehind: WalkableTest = (_x, z) => z < 1.2

function settle(rig: ThirdPersonRig, eye: Vector3, active: boolean, walkable: WalkableTest, pitch = 0): Vector3 {
  const out = new Vector3()
  for (let frame = 0; frame < 240; frame += 1) rig.place(out, eye, 0, pitch, active, 1 / 60, walkable)
  return out
}

describe('clearDistance', () => {
  it('returns the full boom in open space', () => {
    expect(clearDistance(0, 0, 0, 1, 0, 3, openFloor)).toBe(3)
  })

  it('stops before the first blocked sample', () => {
    const distance = clearDistance(0, 0, 0, 1, 0, 3.2, wallBehind)
    expect(distance).toBeLessThan(1.2)
    expect(distance).toBeGreaterThan(0.9)
  })

  it('collapses to the eye when blocked immediately', () => {
    expect(clearDistance(0, 0, 0, 1, 0, 3, () => false)).toBe(0)
  })
})

describe('ThirdPersonRig', () => {
  const eye = new Vector3(0, EYE_HEIGHT, 0)

  it('sits behind the eye and shows the avatar in open space', () => {
    const rig = new ThirdPersonRig()
    const camera = settle(rig, eye, true, openFloor)
    expect(camera.z).toBeGreaterThan(THIRD_PERSON.distance * 0.95)
    expect(rig.avatarVisible).toBe(true)
  })

  it('pulls in against a wall and hides the avatar when too close', () => {
    const rig = new ThirdPersonRig()
    const camera = settle(rig, eye, true, (_x, z) => z < 0.5)
    expect(camera.z).toBeLessThan(0.5)
    expect(rig.avatarVisible).toBe(false)
  })

  it('returns to the eye in first-person mode', () => {
    const rig = new ThirdPersonRig()
    settle(rig, eye, true, openFloor)
    const camera = settle(rig, eye, false, openFloor)
    expect(camera.distanceTo(eye)).toBeLessThan(1e-3)
  })

  it('never drops the camera below the floor clearance', () => {
    const rig = new ThirdPersonRig()
    const camera = settle(rig, eye, true, openFloor, 0.8)
    expect(camera.y).toBeGreaterThanOrEqual(THIRD_PERSON.floorClearance - 1e-9)
  })
})
