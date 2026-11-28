import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
  Points,
  PointsMaterial,
  SRGBColorSpace,
  type Group,
  type Mesh,
} from 'three'
import { seededRandom } from '../../lib/math'
import { useMaterials } from '../materials/MaterialsContext'

const LAYERS = [1.05, 1.75, 2.45, 3.15, 3.85]

function sprite(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32)
    gradient.addColorStop(0, 'rgba(255,255,255,1)')
    gradient.addColorStop(0.3, 'rgba(140,230,255,0.9)')
    gradient.addColorStop(1, 'rgba(60,180,255,0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 64, 64)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export function HolographicInstallation({ reducedMotion }: { reducedMotion: boolean }) {
  const library = useMaterials()
  const core = useRef<Group>(null)
  const rings = useRef<(Mesh | null)[]>([])
  const parts = useMemo(() => {
    const random = seededRandom(17)
    const positions: number[] = []
    const layerNodes: number[][][] = []
    for (const height of LAYERS) {
      const nodes: number[][] = []
      const count = 26
      for (let index = 0; index < count; index += 1) {
        const radius = 1.15 * Math.sqrt((index + 0.5) / count)
        const angle = index * 2.39996 + height
        const point = [Math.cos(angle) * radius, height + (random() - 0.5) * 0.08, Math.sin(angle) * radius]
        nodes.push(point)
        positions.push(point[0], point[1], point[2])
      }
      layerNodes.push(nodes)
    }
    const links: number[] = []
    for (let layer = 0; layer < layerNodes.length - 1; layer += 1) {
      layerNodes[layer].forEach((node, index) => {
        if (index % 2 !== 0) return
        const next = layerNodes[layer + 1][(index * 7) % layerNodes[layer + 1].length]
        links.push(node[0], node[1], node[2], next[0], next[1], next[2])
      })
    }
    const pointGeometry = new BufferGeometry()
    pointGeometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    const texture = sprite()
    const points = new Points(
      pointGeometry,
      new PointsMaterial({
        size: 0.16,
        map: texture,
        transparent: true,
        depthWrite: false,
        color: new Color('#bdf3ff').multiplyScalar(1.6),
        toneMapped: false,
      }),
    )
    const lineGeometry = new BufferGeometry()
    lineGeometry.setAttribute('position', new Float32BufferAttribute(links, 3))
    const lines = new LineSegments(
      lineGeometry,
      new LineBasicMaterial({ color: '#3fb9ff', transparent: true, opacity: 0.42, depthWrite: false }),
    )
    return { points, lines, texture }
  }, [])

  useEffect(
    () => () => {
      parts.points.geometry.dispose()
      ;(parts.points.material as PointsMaterial).dispose()
      parts.lines.geometry.dispose()
      ;(parts.lines.material as LineBasicMaterial).dispose()
      parts.texture.dispose()
    },
    [parts],
  )

  useFrame((state, delta) => {
    const speed = reducedMotion ? 0.04 : 1
    if (core.current) core.current.rotation.y += delta * 0.12 * speed
    rings.current.forEach((ring, index) => {
      if (!ring) return
      ring.rotation.z += delta * (index % 2 === 0 ? 0.25 : -0.18) * speed
      ring.position.y = LAYERS[index] + Math.sin(state.clock.elapsedTime * 0.6 + index) * 0.03 * speed
    })
  })

  return (
    <group>
      <mesh material={library.get('galleryWhite')} position={[0, 0.14, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.55, 1.6, 0.28, 64]} />
      </mesh>
      <mesh material={library.get('darkDisplayGlass')} position={[0, 0.285, 0]}>
        <cylinderGeometry args={[1.38, 1.38, 0.02, 64]} />
      </mesh>
      <mesh material={library.get('cyanEmission')} position={[0, 0.297, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.32, 1.38, 96]} />
      </mesh>
      <mesh material={library.get('cyanEmission')} position={[0, 2.35, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 4.1, 8]} />
      </mesh>
      {Array.from({ length: 6 }, (_, index) => {
        const angle = (index / 6) * Math.PI * 2
        return (
          <mesh key={index} material={library.get('softSilver')} position={[Math.cos(angle) * 1.6, 2.3, Math.sin(angle) * 1.6]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, 4.1, 8]} />
          </mesh>
        )
      })}
      <mesh material={library.get('softSilver')} position={[0, 4.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.6, 0.035, 8, 96]} />
      </mesh>
      {LAYERS.map((height, index) => (
        <mesh
          key={height}
          ref={(mesh) => {
            rings.current[index] = mesh
          }}
          material={library.get(index % 2 === 0 ? 'cyanEmission' : 'blueEmission')}
          position={[0, height, 0]}
          rotation={[Math.PI / 2 + (index - 2) * 0.05, 0, 0]}
        >
          <torusGeometry args={[1.22 + (index % 2) * 0.12, 0.009, 6, 128]} />
        </mesh>
      ))}
      <group ref={core}>
        <primitive object={parts.points} />
        <primitive object={parts.lines} />
      </group>
    </group>
  )
}
