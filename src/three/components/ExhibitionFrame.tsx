import type { ReactNode } from 'react'
import type { Vec3 } from '../../lib/math'
import { useMaterials } from '../materials/MaterialsContext'
import type { MaterialKey } from '../materials/presets'

interface ExhibitionFrameProps {
  readonly position: Vec3
  readonly rotationY: number
  readonly width: number
  readonly height: number
  readonly panel: MaterialKey
  readonly frame?: MaterialKey
  readonly children?: ReactNode
}

export function ExhibitionFrame({ position, rotationY, width, height, panel, frame = 'softSilver', children }: ExhibitionFrameProps) {
  const library = useMaterials()
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      <mesh material={library.get(frame)} castShadow receiveShadow>
        <boxGeometry args={[width + 0.16, height + 0.16, 0.08]} />
      </mesh>
      <mesh material={library.get(panel)} position={[0, 0, 0.0415]} receiveShadow>
        <planeGeometry args={[width, height]} />
      </mesh>
      <group position={[0, 0, 0.046]}>{children}</group>
    </group>
  )
}
