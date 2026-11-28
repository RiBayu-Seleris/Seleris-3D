import { useTexture } from '@react-three/drei'
import { useEffect } from 'react'
import { SRGBColorSpace, type Texture } from 'three'
import { galleryToWorld, type GalleryFrame } from '../../architecture/galleries'
import { addNearbyTarget } from '../../camera/nearby'
import { addWalkBlocker } from '../../camera/walkArea'

export interface NearbySpec {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly reach: number
}

export interface BlockerSpec {
  readonly x: number
  readonly z: number
  readonly radius: number
}

export function useGalleryRegistration(frame: GalleryFrame, nearby: readonly NearbySpec[], blockers: readonly BlockerSpec[]) {
  useEffect(() => {
    const disposers = [
      ...nearby.map((spec) => {
        const [x, , z] = galleryToWorld(frame, spec.x, 0, spec.z)
        return addNearbyTarget({ id: spec.id, x, z, reach: spec.reach, level: frame.level })
      }),
      ...blockers.map((spec) => {
        const [cx, , cz] = galleryToWorld(frame, spec.x, 0, spec.z)
        return addWalkBlocker((x, z, level) => level === frame.level && Math.hypot(x - cx, z - cz) < spec.radius)
      }),
    ]
    return () => {
      for (const dispose of disposers) dispose()
    }
  }, [blockers, frame, nearby])
}

export function useSrgbTexture(url: string): Texture {
  return useTexture(url, (texture) => {
    const list = Array.isArray(texture) ? texture : [texture]
    for (const item of list) {
      item.colorSpace = SRGBColorSpace
      item.anisotropy = 8
    }
  }) as Texture
}
