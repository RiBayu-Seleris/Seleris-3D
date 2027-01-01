import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Vector3, type Object3D } from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { describe, expect, it, vi } from 'vitest'
import { damp } from '../../lib/math'
import { readClipMeta } from './clipMeta'
import { FootLock } from './FootLock'
import { HumanRig } from './HumanRig'

const STEP = 1 / 60
const CLIPS = ['clips-male.glb', 'clips-female.glb']

async function load(file: string): Promise<GLTF> {
  const data = readFileSync(resolve(process.cwd(), 'public/avatars', file))
  const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
  return new Promise((done, fail) => new GLTFLoader().parse(buffer, '', done, fail))
}

function makeRig(gltf: GLTF): HumanRig {
  const rig = new HumanRig(clone(gltf.scene), gltf.animations, readClipMeta(gltf.scene.userData)!)
  rig.place(0)
  return rig
}

function at(root: Object3D, name: string): Vector3 {
  return root.getObjectByName(name)!.getWorldPosition(new Vector3())
}

interface Walk {
  readonly start: number
  readonly hold: number
  readonly direction: 1 | -1
}

function walk(rig: HumanRig, plan: Walk, seconds: number, observe: (time: number, walking: boolean) => void): void {
  let speed = 0
  for (let frame = 0; frame < Math.round(seconds / STEP); frame += 1) {
    const time = frame * STEP
    const walking = time >= plan.start && time < plan.start + plan.hold
    speed = damp(speed, walking ? 2 : 0, 7, STEP)
    rig.root.position.z -= plan.direction * speed * STEP
    const travel = speed > 0.05 ? (plan.direction > 0 ? 0 : Math.PI) : null
    rig.update(STEP, { speed, facing: 0, look: 0, travel, turnInPlace: false })
    rig.root.updateMatrixWorld(true)
    observe(time, walking)
  }
}

function stopSlide(gltf: GLTF): number {
  let total = 0
  let stops = 0
  for (let hold = 0.5; hold <= 1.75; hold += 0.125) {
    const rig = makeRig(gltf)
    const previous = { L: new Vector3(), R: new Vector3() }
    walk(rig, { start: 0, hold, direction: 1 }, hold + 1.2, (time) => {
      for (const side of ['L', 'R'] as const) {
        const ankle = at(rig.root, `Bip01_${side}_Foot`)
        const flat = ankle.y < 0.115 && previous[side].y < 0.115
        if (time >= hold && flat) total += Math.hypot(ankle.x - previous[side].x, ankle.z - previous[side].z)
        previous[side].copy(ankle)
      }
    })
    rig.stop()
    stops += 1
  }
  return total / stops
}

describe('FootLock with the shipped clips', () => {
  it.each(CLIPS)('%s: keeps planted feet from sliding when stopping', async (file) => {
    const gltf = await load(file)
    const locked = stopSlide(gltf)
    const spy = vi.spyOn(FootLock.prototype, 'update').mockImplementation(() => undefined)
    const free = stopSlide(gltf)
    spy.mockRestore()
    expect(locked).toBeLessThan(free * 0.25)
    expect(locked).toBeLessThan(0.05)
  })

  it.each(CLIPS)('%s: starts walking from idle without a corrective step', async (file) => {
    const gltf = await load(file)
    for (const direction of [1, -1] as const) {
      const rig = makeRig(gltf)
      let stepped = false
      walk(rig, { start: 0.5, hold: 2, direction }, 2.5, (_, walking) => {
        if (walking && rig.feet.stepping) stepped = true
      })
      rig.stop()
      expect(stepped).toBe(false)
    }
  })

  it.each(CLIPS)('%s: never pops a foot that rests on the floor', async (file) => {
    const gltf = await load(file)
    let worst = 0
    for (const direction of [1, -1] as const) {
      for (let hold = 1.2; hold < 2.3; hold += 1 / 6) {
        const rig = makeRig(gltf)
        const previous = { L: new Vector3(), R: new Vector3() }
        walk(rig, { start: 0.5, hold, direction }, hold + 2.5, (time) => {
          for (const side of ['L', 'R'] as const) {
            const ankle = at(rig.root, `Bip01_${side}_Foot`)
            if (time > 0 && ankle.y < 0.115 && previous[side].y < 0.115) worst = Math.max(worst, Math.hypot(ankle.x - previous[side].x, ankle.z - previous[side].z))
            previous[side].copy(ankle)
          }
        })
        rig.stop()
      }
    }
    expect(worst).toBeLessThan(0.035)
  })

  it.each(CLIPS)('%s: steps the feet back into the standing stance after a stop', async (file) => {
    const gltf = await load(file)
    const resting = makeRig(gltf)
    walk(resting, { start: 0, hold: 0, direction: 1 }, 1, () => undefined)
    const stance = at(resting.root, 'Bip01_L_Foot').distanceTo(at(resting.root, 'Bip01_R_Foot'))
    resting.stop()
    for (let hold = 1.2; hold < 2.3; hold += 1 / 6) {
      const rig = makeRig(gltf)
      walk(rig, { start: 0.5, hold, direction: 1 }, hold + 3, () => undefined)
      const spread = at(rig.root, 'Bip01_L_Foot').distanceTo(at(rig.root, 'Bip01_R_Foot'))
      expect(rig.feet.stepping).toBe(false)
      expect(rig.feet.planted).toBe(2)
      expect(Math.abs(spread - stance)).toBeLessThan(0.12)
      rig.stop()
    }
  })

  it('bends knees forward and keeps bone lengths while the foot lock works', async () => {
    const rig = makeRig(await load('clips-male.glb'))
    rig.root.updateMatrixWorld(true)
    const thighLength = at(rig.root, 'Bip01_L_Thigh').distanceTo(at(rig.root, 'Bip01_L_Calf'))
    const calfLength = at(rig.root, 'Bip01_L_Calf').distanceTo(at(rig.root, 'Bip01_L_Foot'))
    let backwardKnee = 0
    walk(rig, { start: 0, hold: 2.5, direction: 1 }, 4, () => {
      const hip = at(rig.root, 'Bip01_L_Thigh')
      const knee = at(rig.root, 'Bip01_L_Calf')
      const ankle = at(rig.root, 'Bip01_L_Foot')
      expect(hip.distanceTo(knee)).toBeCloseTo(thighLength, 3)
      expect(knee.distanceTo(ankle)).toBeCloseTo(calfLength, 3)
      const line = ankle.clone().sub(hip).normalize()
      const offset = knee.clone().sub(hip).sub(line.multiplyScalar(knee.clone().sub(hip).dot(line)))
      backwardKnee = Math.max(backwardKnee, offset.z)
    })
    expect(backwardKnee).toBeLessThan(0.02)
    rig.stop()
  })
})
