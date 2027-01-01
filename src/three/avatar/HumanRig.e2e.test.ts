import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Quaternion, Vector3, type Object3D } from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { describe, expect, it } from 'vitest'
import { readClipMeta, type ClipMeta } from './clipMeta'
import { HumanRig } from './HumanRig'
import type { LocomotionInput } from './locomotion/LocomotionState'

async function load(file: string): Promise<GLTF> {
  const data = readFileSync(resolve(process.cwd(), 'public/avatars', file))
  const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
  return new Promise((resolve, reject) => new GLTFLoader().parse(buffer, '', resolve, reject))
}

function makeRig(gltf: GLTF, meta: ClipMeta): HumanRig {
  const rig = new HumanRig(clone(gltf.scene), gltf.animations, meta)
  rig.place(0)
  return rig
}

function at(root: Object3D, name: string): Vector3 {
  return root.getObjectByName(name)!.getWorldPosition(new Vector3())
}

function input(speed: number, travel: number | null = 0, look = 0): LocomotionInput {
  return { speed, facing: 0, look, travel, turnInPlace: false }
}

interface Contact {
  heel: number
  toe: number
  heelZ: number
  toeZ: number
}

function contact(root: Object3D, side: 'L' | 'R'): Contact {
  const foot = at(root, `Bip01_${side}_Foot`)
  const toe = at(root, `Bip01_${side}_Toe0`)
  return { heel: foot.y - 0.1, toe: toe.y, heelZ: foot.z, toeZ: toe.z }
}

function measureSlip(gltf: GLTF, meta: ClipMeta, speed: number, direction: 1 | -1 = 1): number {
  const rig = makeRig(gltf, meta)
  const step = 1 / 120
  const frames: Record<'L' | 'R', Contact>[] = []
  let z = 0
  for (let frame = 0; frame < 720; frame += 1) {
    z -= direction * speed * step
    rig.root.position.z = z
    rig.update(step, input(speed, direction > 0 ? 0 : Math.PI))
    rig.root.updateMatrixWorld(true)
    if (frame > 240) frames.push({ L: contact(rig.root, 'L'), R: contact(rig.root, 'R') })
  }
  rig.stop()
  const lowest = { L: Infinity, R: Infinity }
  for (const row of frames) for (const side of ['L', 'R'] as const) lowest[side] = Math.min(lowest[side], row[side].toe, row[side].heel)
  const drift: number[] = []
  for (let index = 1; index < frames.length; index += 1) {
    for (const side of ['L', 'R'] as const) {
      const a = frames[index - 1][side]
      const b = frames[index][side]
      const floor = lowest[side] + 0.012
      if (a.toe < floor && b.toe < floor && a.heel > floor) drift.push(Math.abs(b.toeZ - a.toeZ) / step)
      else if (a.heel < floor && b.heel < floor && a.toe > floor) drift.push(Math.abs(b.heelZ - a.heelZ) / step)
    }
  }
  drift.sort((a, b) => a - b)
  return drift[Math.floor(drift.length / 2)]
}

describe('HumanRig with the shipped clips', () => {
  it.each(['clips-male.glb', 'clips-female.glb'])('%s has valid metadata and binds every track', async (file) => {
    const gltf = await load(file)
    const meta = readClipMeta(gltf.scene.userData)
    expect(meta).not.toBeNull()
    const names = new Set<string>()
    gltf.scene.traverse((object) => names.add(object.name))
    for (const clip of gltf.animations) for (const track of clip.tracks) expect(names.has(track.name.split('.')[0])).toBe(true)
    expect(gltf.animations.map((clip) => clip.name).sort()).toEqual(['idle', 'run', 'sprint', 'turnLeft', 'turnRight', 'walk', 'walkFast'])
  })

  it.each([
    ['clips-male.glb', 2, 1],
    ['clips-male.glb', 4.6, 1],
    ['clips-female.glb', 2, 1],
    ['clips-female.glb', 4.6, 1],
    ['clips-male.glb', 2, -1],
    ['clips-female.glb', 2, -1],
  ] as const)('%s keeps planted-foot slip under a tenth of the ground speed (%s m/s, direction %s)', async (file, speed, direction) => {
    const gltf = await load(file)
    const slip = measureSlip(gltf, readClipMeta(gltf.scene.userData)!, speed, direction)
    expect(slip / speed).toBeLessThan(0.1)
  })

  it('turns the chest and head toward the look direction while hips and feet stay put', async () => {
    const gltf = await load('clips-male.glb')
    const meta = readClipMeta(gltf.scene.userData)!
    const straight = makeRig(gltf, meta)
    const aiming = makeRig(gltf, meta)
    for (let frame = 0; frame < 90; frame += 1) {
      straight.update(1 / 60, input(0, null, 0))
      aiming.update(1 / 60, input(0, null, 0.6))
    }
    const world = (rig: HumanRig, name: string) => rig.root.getObjectByName(name)!.getWorldQuaternion(new Quaternion())
    straight.root.updateMatrixWorld(true)
    aiming.root.updateMatrixWorld(true)
    expect(world(straight, 'Bip01_Head').angleTo(world(aiming, 'Bip01_Head'))).toBeCloseTo(0.6, 1)
    expect(world(straight, 'Bip01_Pelvis').angleTo(world(aiming, 'Bip01_Pelvis'))).toBeLessThan(1e-3)
    expect(at(straight.root, 'Bip01_L_Foot').distanceTo(at(aiming.root, 'Bip01_L_Foot'))).toBeLessThan(1e-3)
    straight.stop()
    aiming.stop()
  })

  it('moves the legs and settles back to idle when stopping', async () => {
    const gltf = await load('clips-male.glb')
    const rig = makeRig(gltf, readClipMeta(gltf.scene.userData)!)
    const thigh = rig.root.getObjectByName('Bip01_L_Thigh')!
    const start = thigh.quaternion.clone()
    for (let frame = 0; frame < 60; frame += 1) rig.update(1 / 60, input(2))
    expect(thigh.quaternion.angleTo(start)).toBeGreaterThan(0.05)
    for (let frame = 0; frame < 120; frame += 1) rig.update(1 / 60, input(0))
    expect(rig.state.mix.idle).toBe(1)
    rig.stop()
  })
})
