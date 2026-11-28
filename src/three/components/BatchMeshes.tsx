import { useEffect } from 'react'
import type { BufferGeometry } from 'three'
import { useMaterials } from '../materials/MaterialsContext'
import { SHADOW_RULES, type MaterialKey } from '../materials/presets'

interface BatchMeshesProps {
  readonly geometries: Map<MaterialKey, BufferGeometry>
  readonly shadows: boolean
}

export function BatchMeshes({ geometries, shadows }: BatchMeshesProps) {
  const library = useMaterials()
  useEffect(
    () => () => {
      for (const geometry of geometries.values()) geometry.dispose()
    },
    [geometries],
  )
  return (
    <>
      {[...geometries].map(([key, geometry]) => (
        <mesh
          key={key}
          geometry={geometry}
          material={library.get(key)}
          castShadow={shadows && SHADOW_RULES[key].cast}
          receiveShadow={shadows && SHADOW_RULES[key].receive}
        />
      ))}
    </>
  )
}
