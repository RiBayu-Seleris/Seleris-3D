import ReactThreeTestRenderer from '@react-three/test-renderer'
import type { Mesh } from 'three'
import { describe, expect, it } from 'vitest'
import { AvatarFigure } from './AvatarFigure'
import { LOCAL_LOOK, guestLook } from './avatarLook'

describe('AvatarFigure', () => {
  it('mounts, animates the gait and disposes its materials', async () => {
    let speed = 2.6
    const renderer = await ReactThreeTestRenderer.create(<AvatarFigure look={LOCAL_LOOK} readSpeed={() => speed} />)
    const meshes: Mesh[] = []
    renderer.scene.instance.traverse((object) => {
      if ((object as Mesh).isMesh) meshes.push(object as Mesh)
    })
    expect(meshes.length).toBeGreaterThan(20)
    const before = renderer.scene.instance.children[0].children[0].rotation.x
    await ReactThreeTestRenderer.act(async () => {
      await renderer.advanceFrames(20, 1 / 60)
    })
    const leftHip = renderer.scene.instance.children[0].children[0]
    expect(leftHip.rotation.x).not.toBe(before)
    speed = 0
    let disposed = 0
    for (const mesh of meshes) (mesh.material as { addEventListener: (type: string, fn: () => void) => void }).addEventListener('dispose', () => (disposed += 1))
    await renderer.unmount()
    expect(disposed).toBeGreaterThan(0)
  })

  it('gives guests a stable colour from their id', () => {
    expect(guestLook('guest-a')).toEqual(guestLook('guest-a'))
  })
})
