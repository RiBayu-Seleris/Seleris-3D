import { useGLTF } from '@react-three/drei'
import { useLayoutEffect, useMemo } from 'react'
import type { Mesh, Object3D } from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { readClipMeta } from './clipMeta'
import { HumanRig } from './HumanRig'
import { CLIP_URLS, type Character } from './roster'

function prepareModel(source: Object3D): Object3D {
  const model = clone(source)
  model.traverse((object) => {
    const mesh = object as Mesh
    if (!mesh.isMesh) return
    mesh.castShadow = false
    mesh.receiveShadow = false
  })
  return model
}

export function useHumanRig(character: Character): HumanRig {
  const model = useGLTF(character.model, false, false)
  const clips = useGLTF(CLIP_URLS[character.clips], false, false)
  const rig = useMemo(() => {
    const meta = readClipMeta(clips.scene.userData)
    if (!meta) throw new Error(`Avatar clip metadata invalid: ${character.clips}`)
    return new HumanRig(prepareModel(model.scene), clips.animations, meta)
  }, [model.scene, clips, character.clips])
  useLayoutEffect(() => {
    rig.start()
    return () => rig.stop()
  }, [rig])
  return rig
}

export function preloadCharacter(character: Character): void {
  useGLTF.preload(character.model, false, false)
  useGLTF.preload(CLIP_URLS[character.clips], false, false)
}
