import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import ReactThreeTestRenderer from '@react-three/test-renderer'
import { StrictMode, act, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { Quaternion, type Object3D } from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { HumanAvatar, type MotionReader } from './HumanAvatar'
import { HumanRig } from './HumanRig'
import type { LocomotionInput } from './locomotion/LocomotionState'
import { CHARACTERS, CLIP_URLS, type Character } from './roster'
import { useHumanRig } from './useHumanRig'

const library = vi.hoisted(() => new Map<string, unknown>())

vi.mock('@react-three/drei', () => ({
  useGLTF: Object.assign((url: string) => library.get(url), { preload: () => undefined }),
}))

const GLB_MAGIC = 0x46546c67
const JSON_CHUNK = 0x4e4f534a
const TEXTURE_SLOTS = ['normalTexture', 'occlusionTexture', 'emissiveTexture']
const PBR_TEXTURE_SLOTS = ['baseColorTexture', 'metallicRoughnessTexture']

function withoutTextures(data: Uint8Array): ArrayBuffer {
  const reader = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const jsonLength = reader.getUint32(12, true)
  const json = JSON.parse(new TextDecoder().decode(data.subarray(20, 20 + jsonLength)))
  delete json.textures
  delete json.images
  delete json.samplers
  for (const material of json.materials ?? []) {
    for (const slot of TEXTURE_SLOTS) delete material[slot]
    for (const slot of PBR_TEXTURE_SLOTS) delete material.pbrMetallicRoughness?.[slot]
  }
  const text = new TextEncoder().encode(JSON.stringify(json))
  const paddedLength = Math.ceil(text.length / 4) * 4
  const binary = data.subarray(20 + jsonLength)
  const output = new Uint8Array(20 + paddedLength + binary.length)
  const writer = new DataView(output.buffer)
  writer.setUint32(0, GLB_MAGIC, true)
  writer.setUint32(4, 2, true)
  writer.setUint32(8, output.length, true)
  writer.setUint32(12, paddedLength, true)
  writer.setUint32(16, JSON_CHUNK, true)
  output.fill(0x20, 20, 20 + paddedLength)
  output.set(text, 20)
  output.set(binary, 20 + paddedLength)
  return output.buffer
}

async function load(url: string): Promise<GLTF> {
  const data = readFileSync(resolve(process.cwd(), 'public/avatars', url.split('/').pop()!))
  const buffer = withoutTextures(new Uint8Array(data.buffer, data.byteOffset, data.byteLength))
  return new Promise((done, fail) => new GLTFLoader().parse(buffer, '', done, fail))
}

function bone(root: Object3D, name: string): Object3D {
  const found = root.getObjectByName(name)
  if (!found) throw new Error(`Bone missing: ${name}`)
  return found
}

const walking: MotionReader = (out) => {
  out.speed = 2
  out.facing = 0
  out.look = 0
  out.travel = 0
  out.turnInPlace = false
  return true
}

function restArm(character: Character): Quaternion {
  return bone((library.get(character.model) as GLTF).scene, 'Bip01_L_UpperArm').quaternion.clone()
}

async function observeRendered(character: Character): Promise<{ armFromRest: number; thighSwing: number }> {
  const renderer = await ReactThreeTestRenderer.create(<HumanAvatar character={character} readMotion={walking} />)
  const scene = renderer.scene.instance
  const thigh = bone(scene, 'Bip01_L_Thigh')
  await renderer.advanceFrames(30, 1 / 60)
  const first = thigh.quaternion.clone()
  let thighSwing = 0
  for (let frame = 0; frame < 90; frame += 1) {
    await renderer.advanceFrames(1, 1 / 60)
    thighSwing = Math.max(thighSwing, first.angleTo(thigh.quaternion))
  }
  const armFromRest = restArm(character).angleTo(bone(scene, 'Bip01_L_UpperArm').quaternion)
  await renderer.unmount()
  return { armFromRest, thighSwing }
}

interface ProbeProps {
  readonly character: Character
  readonly onRig: (rig: HumanRig) => void
}

function Probe({ character, onRig }: ProbeProps) {
  const rig = useHumanRig(character)
  useEffect(() => {
    onRig(rig)
  }, [rig, onRig])
  return null
}

async function mountStrict(character: Character): Promise<{ rig: HumanRig; unmount: () => Promise<void> }> {
  const seen: { rig?: HumanRig } = {}
  const root = createRoot(document.createElement('div'))
  await act(async () => {
    root.render(
      <StrictMode>
        <Probe
          character={character}
          onRig={(rig) => {
            seen.rig = rig
          }}
        />
      </StrictMode>,
    )
  })
  if (!seen.rig) throw new Error('Rig was not created')
  return { rig: seen.rig, unmount: () => act(async () => root.unmount()) }
}

describe('HumanAvatar with the shipped avatars', () => {
  beforeAll(async () => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
    const urls = new Set([...CHARACTERS.map((character) => character.model), ...Object.values(CLIP_URLS)])
    for (const url of urls) library.set(url, await load(url))
  })

  it.each(CHARACTERS.map((character) => [character.id, character] as const))(
    '%s leaves the A-pose and swings its legs when rendered through React Three Fiber',
    async (_, character) => {
      const seen = await observeRendered(character)
      expect(seen.armFromRest).toBeGreaterThan(0.3)
      expect(seen.thighSwing).toBeGreaterThan(0.4)
    },
  )

  it.each(CHARACTERS.map((character) => [character.id, character] as const))(
    '%s keeps animating after React StrictMode replays the rig effects',
    async (_, character) => {
      const stop = vi.spyOn(HumanRig.prototype, 'stop')
      const { rig, unmount } = await mountStrict(character)
      expect(stop).toHaveBeenCalled()
      const input: LocomotionInput = { speed: 0, facing: 0, look: 0, travel: null, turnInPlace: false }
      const arm = bone(rig.root, 'Bip01_L_UpperArm')
      for (let frame = 0; frame < 60; frame += 1) {
        walking(input)
        rig.update(1 / 60, input)
      }
      expect(restArm(character).angleTo(arm.quaternion)).toBeGreaterThan(0.3)
      await unmount()
      stop.mockRestore()
    },
  )
})
