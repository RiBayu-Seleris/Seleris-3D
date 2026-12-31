import { useEffect, useMemo } from 'react'
import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace } from 'three'

const SIZE = 64

function createShadowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2)
    gradient.addColorStop(0, 'rgba(10, 20, 30, 0.55)')
    gradient.addColorStop(0.45, 'rgba(10, 20, 30, 0.3)')
    gradient.addColorStop(1, 'rgba(10, 20, 30, 0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, SIZE, SIZE)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export function ContactShadow({ radius = 0.42 }: { radius?: number }) {
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        map: createShadowTexture(),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        toneMapped: false,
      }),
    [],
  )
  useEffect(
    () => () => {
      material.map?.dispose()
      material.dispose()
    },
    [material],
  )
  return (
    <mesh material={material} position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <planeGeometry args={[radius * 2, radius * 2]} />
    </mesh>
  )
}
