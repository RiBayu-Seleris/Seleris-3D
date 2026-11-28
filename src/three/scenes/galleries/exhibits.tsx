import { Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import type { Group } from 'three'
import { damp, type Vec3 } from '../../../lib/math'
import { useExperience } from '../../../state/experience'
import type { GalleryFrame } from '../../architecture/galleries'
import { Hotspot } from '../../components/Hotspot'
import { FONTS, SIGN_CHARACTERS } from '../../fonts'
import { useMaterials } from '../../materials/MaterialsContext'
import { useSrgbTexture } from './galleryHooks'

export const INK = '#1b2833'
export const MUTED = '#5d6b78'
export const NAVY = '#195279'

export function GalleryGroup({ frame, children }: { frame: GalleryFrame; children: ReactNode }) {
  return (
    <group position={[frame.origin[0], frame.floorY, frame.origin[1]]} rotation={[0, -frame.angle, 0]}>
      {children}
    </group>
  )
}

interface LabelProps {
  readonly text: string
  readonly size: number
  readonly color?: string
  readonly font?: string
  readonly spacing?: number
  readonly position: Vec3
  readonly anchorX?: 'left' | 'center' | 'right'
  readonly anchorY?: 'top' | 'middle' | 'bottom'
  readonly maxWidth?: number
  readonly align?: 'left' | 'center' | 'right'
  readonly lineHeight?: number
}

export function Label({
  text,
  size,
  color = INK,
  font = FONTS.medium,
  spacing = 0.02,
  position,
  anchorX = 'center',
  anchorY = 'middle',
  maxWidth,
  align = 'center',
  lineHeight = 1.35,
}: LabelProps) {
  return (
    <Text
      font={font}
      characters={SIGN_CHARACTERS}
      material-depthWrite={false}
      fontSize={size}
      letterSpacing={spacing}
      color={color}
      anchorX={anchorX}
      anchorY={anchorY}
      position={[position[0], position[1], position[2]]}
      maxWidth={maxWidth}
      textAlign={align}
      lineHeight={lineHeight}
    >
      {text}
    </Text>
  )
}

interface PhotoFrameProps {
  readonly url: string
  readonly width: number
  readonly height: number
  readonly position: Vec3
  readonly rotationY: number
  readonly fit?: 'cover' | 'contain'
  readonly hoverId?: string
  readonly onSelect?: () => void
  readonly selected?: boolean
  readonly backing?: 'paper' | 'softSilver'
}

export function PhotoFrame({
  url,
  width,
  height,
  position,
  rotationY,
  fit = 'cover',
  hoverId,
  onSelect,
  selected = false,
  backing = 'paper',
}: PhotoFrameProps) {
  const library = useMaterials()
  const texture = useSrgbTexture(url)
  const group = useRef<Group>(null)
  const scale = useRef(1)
  const image = texture.image as { width?: number; height?: number } | undefined
  const aspect = image?.width && image?.height ? image.width / image.height : 1
  const plane = useMemo(() => {
    if (fit === 'cover') return [width, height] as const
    const inner = [width * 0.82, height * 0.82] as const
    return aspect > inner[0] / inner[1] ? ([inner[0], inner[0] / aspect] as const) : ([inner[1] * aspect, inner[1]] as const)
  }, [aspect, fit, height, width])
  useEffect(() => {
    if (fit !== 'cover') return
    const target = width / height
    if (aspect > target) {
      texture.repeat.set(target / aspect, 1)
      texture.offset.set((1 - target / aspect) / 2, 0)
    } else {
      texture.repeat.set(1, aspect / target)
      texture.offset.set(0, (1 - aspect / target) / 2)
    }
    texture.needsUpdate = true
  }, [aspect, fit, height, texture, width])
  useFrame((_, delta) => {
    if (!group.current || !hoverId) return
    const hovered = useExperience.getState().hovered === hoverId
    scale.current = damp(scale.current, hovered || selected ? 1.035 : 1, 8, Math.min(delta, 0.1))
    group.current.scale.setScalar(scale.current)
  })
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      <group ref={group}>
        <mesh material={library.get(selected ? 'cyanEmission' : 'softSilver')} position={[0, 0, -0.03]}>
          <boxGeometry args={[width + 0.12, height + 0.12, 0.05]} />
        </mesh>
        <mesh material={library.get(backing)} position={[0, 0, -0.002]}>
          <planeGeometry args={[width, height]} />
        </mesh>
        <mesh position={[0, 0, 0.004]}>
          <planeGeometry args={[plane[0], plane[1]]} />
          <meshBasicMaterial map={texture} transparent toneMapped />
        </mesh>
      </group>
      {hoverId && onSelect ? (
        <Hotspot id={hoverId} position={[0, 0, 0.1]} size={[width + 0.2, height + 0.2, 0.2]} onSelect={onSelect} />
      ) : null}
    </group>
  )
}

export function Vitrine({ position, rotationY = 0, lines }: { position: Vec3; rotationY?: number; lines: readonly string[] }) {
  const library = useMaterials()
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      <mesh material={library.get('galleryWhite')} position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.9, 0.85]} />
      </mesh>
      <mesh material={library.get('softSilver')} position={[0, 0.915, 0]}>
        <boxGeometry args={[2.24, 0.03, 0.89]} />
      </mesh>
      <mesh material={library.get('paper')} position={[0, 0.94, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.7, 0.6]} />
      </mesh>
      <group position={[0, 0.946, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        {lines.map((line, index) => (
          <Label
            key={line}
            text={line}
            size={index === 0 ? 0.075 : 0.052}
            color={index === 0 ? INK : MUTED}
            font={index === 0 ? FONTS.semibold : FONTS.regular}
            position={[0, 0.16 - index * 0.13, 0]}
            maxWidth={1.55}
          />
        ))}
      </group>
      <mesh material={library.get('clearGlass')} position={[0, 1.2, 0]}>
        <boxGeometry args={[2.2, 0.5, 0.85]} />
      </mesh>
      <mesh material={library.get('whiteEmission')} position={[0, 0.02, 0.43]}>
        <boxGeometry args={[2.0, 0.02, 0.02]} />
      </mesh>
    </group>
  )
}

export function WallPanel({
  position,
  rotationY,
  width,
  height,
  eyebrow,
  title,
  body,
  bodySize = 0.105,
}: {
  position: Vec3
  rotationY: number
  width: number
  height: number
  eyebrow?: string
  title: string
  body?: string
  bodySize?: number
}) {
  const library = useMaterials()
  const pad = 0.32
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      <mesh material={library.get('softSilver')} position={[0, 0, -0.03]}>
        <boxGeometry args={[width + 0.1, height + 0.1, 0.05]} />
      </mesh>
      <mesh material={library.get('paper')}>
        <planeGeometry args={[width, height]} />
      </mesh>
      {eyebrow ? (
        <Label
          text={eyebrow.toUpperCase()}
          size={0.075}
          color={MUTED}
          spacing={0.3}
          position={[-width / 2 + pad, height / 2 - pad, 0.005]}
          anchorX="left"
          anchorY="top"
          align="left"
        />
      ) : null}
      <Label
        text={title}
        size={0.2}
        font={FONTS.semibold}
        position={[-width / 2 + pad, height / 2 - pad - (eyebrow ? 0.18 : 0), 0.005]}
        anchorX="left"
        anchorY="top"
        align="left"
        maxWidth={width - pad * 2}
      />
      {body ? (
        <Label
          text={body}
          size={bodySize}
          color="#3a4652"
          font={FONTS.regular}
          position={[-width / 2 + pad, height / 2 - pad - (eyebrow ? 0.18 : 0) - 0.44, 0.005]}
          anchorX="left"
          anchorY="top"
          align="left"
          maxWidth={width - pad * 2}
          lineHeight={1.55}
        />
      ) : null}
    </group>
  )
}

export function ImagePlane({
  url,
  width,
  height,
  position,
  opacity = 1,
}: {
  url: string
  width: number
  height: number
  position: Vec3
  opacity?: number
}) {
  const texture = useSrgbTexture(url)
  const image = texture.image as { width?: number; height?: number } | undefined
  const aspect = image?.width && image?.height ? image.width / image.height : 1
  const size = aspect > width / height ? [width, width / aspect] : [height * aspect, height]
  return (
    <mesh position={[position[0], position[1], position[2]]}>
      <planeGeometry args={[size[0], size[1]]} />
      <meshBasicMaterial map={texture} transparent opacity={opacity} depthWrite={false} toneMapped />
    </mesh>
  )
}
