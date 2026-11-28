import type { ReactNode } from 'react'
import type { Vec3 } from '../../lib/math'
import { useMaterials } from '../materials/MaterialsContext'

interface DigitalDisplayProps {
  readonly position: Vec3
  readonly rotationY: number
  readonly width: number
  readonly height: number
  readonly children?: ReactNode
}

export function DigitalDisplay({ position, rotationY, width, height, children }: DigitalDisplayProps) {
  const library = useMaterials()
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      <mesh material={library.get('softSilver')} castShadow receiveShadow>
        <boxGeometry args={[width + 0.14, height + 0.14, 0.09]} />
      </mesh>
      <mesh material={library.get('screen')} position={[0, 0, 0.0465]}>
        <planeGeometry args={[width, height]} />
      </mesh>
      <group position={[0, 0, 0.05]}>{children}</group>
    </group>
  )
}
