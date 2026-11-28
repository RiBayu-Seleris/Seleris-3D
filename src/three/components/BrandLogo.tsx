import type { Vec3 } from '../../lib/math'
import { useMaterials } from '../materials/MaterialsContext'
import { logoShape } from './logoShape'

interface BrandLogoProps {
  readonly width: number
  readonly position: Vec3
  readonly rotation?: Vec3
  readonly tone: 'dark' | 'light'
}

export function BrandLogo({ width, position, rotation = [0, 0, 0], tone }: BrandLogoProps) {
  const library = useMaterials()
  const { geometry } = logoShape()
  return (
    <mesh
      geometry={geometry}
      material={library.get(tone === 'dark' ? 'logoDark' : 'logoLight')}
      position={[position[0], position[1], position[2]]}
      rotation={[rotation[0], rotation[1], rotation[2]]}
      scale={[width, width, 1]}
    />
  )
}
