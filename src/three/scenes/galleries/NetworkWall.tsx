import { RoundedBox } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import { AdditiveBlending, MeshBasicMaterial, MeshStandardMaterial } from 'three'
import type { Lang } from '../../../content/types'
import { navigation } from '../../../state/navigation'
import { Hotspot } from '../../components/Hotspot'
import { FONTS } from '../../fonts'
import { useMaterials } from '../../materials/MaterialsContext'
import { ImagePlane, Label, MUTED, NAVY } from './exhibits'

export const NETWORK_Z = -4.6

const COLUMNS = 5
const TILE_W = 1.18
const TILE_H = 0.5
const GAP = 0.16
const PAD = 0.3
const DEPTH = 0.17
const FRAME = 0.07
const CENTER_Y = 3.3

export function NetworkWall({
  logos,
  x,
  z,
  side,
  title,
  station,
  language,
}: {
  logos: readonly string[]
  x: number
  z: number
  side: 'left' | 'right'
  title: string
  station: 'ecosystem-partners' | 'ecosystem-clients'
  language: Lang
}) {
  const library = useMaterials()
  const materials = useMemo(
    () => ({
      board: new MeshStandardMaterial({ color: '#e6edf2', roughness: 0.92, metalness: 0, emissive: '#e1e9ef', emissiveIntensity: 0.3 }),
      tile: new MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, metalness: 0, emissive: '#ffffff', emissiveIntensity: 0.32 }),
      glare: new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.07, blending: AdditiveBlending, depthWrite: false }),
    }),
    [],
  )
  useEffect(
    () => () => {
      for (const material of Object.values(materials)) material.dispose()
    },
    [materials],
  )
  const rows = Math.ceil(logos.length / COLUMNS)
  const innerW = COLUMNS * TILE_W + (COLUMNS - 1) * GAP
  const innerH = rows * TILE_H + (rows - 1) * GAP
  const boardW = innerW + PAD * 2
  const boardH = innerH + PAD * 2
  const top = CENTER_Y + boardH / 2
  const bars: { size: [number, number, number]; position: [number, number, number] }[] = [
    { size: [boardW + FRAME * 2, FRAME, DEPTH], position: [0, top + FRAME / 2, DEPTH / 2] },
    { size: [boardW + FRAME * 2, FRAME, DEPTH], position: [0, CENTER_Y - boardH / 2 - FRAME / 2, DEPTH / 2] },
    { size: [FRAME, boardH, DEPTH], position: [-(boardW / 2 + FRAME / 2), CENTER_Y, DEPTH / 2] },
    { size: [FRAME, boardH, DEPTH], position: [boardW / 2 + FRAME / 2, CENTER_Y, DEPTH / 2] },
  ]
  return (
    <group position={[x, 0, z]} rotation={[0, side === 'left' ? Math.PI / 2 : -Math.PI / 2, 0]}>
      <Label
        text={language === 'id' ? 'JARINGAN SELERIS' : 'SELERIS NETWORK'}
        size={0.085}
        spacing={0.32}
        color={MUTED}
        font={FONTS.medium}
        position={[0, top + 0.66, 0.02]}
      />
      <Label text={title} size={0.27} color={NAVY} font={FONTS.semibold} position={[0, top + 0.38, 0.02]} />
      <mesh material={library.get('cyanEmission')} position={[0, top + 0.16, 0.02]}>
        <boxGeometry args={[0.9, 0.018, 0.01]} />
      </mesh>
      <mesh material={materials.board} position={[0, CENTER_Y, 0.03]}>
        <boxGeometry args={[boardW, boardH, 0.06]} />
      </mesh>
      {bars.map((bar) => (
        <mesh key={bar.position.join(':')} material={library.get('brushedMetal')} position={bar.position}>
          <boxGeometry args={bar.size} />
        </mesh>
      ))}
      <mesh material={library.get('whiteEmission')} position={[0, top - 0.035, DEPTH - 0.05]}>
        <boxGeometry args={[boardW - 0.24, 0.014, 0.02]} />
      </mesh>
      {logos.map((logo, index) => {
        const row = Math.floor(index / COLUMNS)
        const inRow = Math.min(COLUMNS, logos.length - row * COLUMNS)
        const column = index % COLUMNS
        const tileX = (column - (inRow - 1) / 2) * (TILE_W + GAP)
        const tileY = CENTER_Y + innerH / 2 - TILE_H / 2 - row * (TILE_H + GAP)
        return (
          <group key={logo} position={[tileX, tileY, 0.085]}>
            <RoundedBox args={[TILE_W, TILE_H, 0.04]} radius={0.05} smoothness={3} material={materials.tile} />
            <ImagePlane url={logo} width={TILE_W * 0.82} height={TILE_H * 0.74} position={[0, 0, 0.022]} />
          </group>
        )
      })}
      <mesh material={library.get('clearGlass')} position={[0, CENTER_Y, DEPTH]}>
        <planeGeometry args={[boardW, boardH]} />
      </mesh>
      {[
        { width: 0.34, offset: -0.24 },
        { width: 0.1, offset: -0.17 },
      ].map((streak) => (
        <mesh
          key={streak.offset}
          material={materials.glare}
          position={[boardW * streak.offset, CENTER_Y, DEPTH + 0.004]}
          rotation={[0, 0, 0.45]}
        >
          <planeGeometry args={[streak.width, boardH * 0.86]} />
        </mesh>
      ))}
      <Hotspot
        id={`spot:${station}`}
        position={[0, CENTER_Y, DEPTH + 0.05]}
        size={[boardW + 0.2, boardH + 0.2, 0.2]}
        onSelect={() => void navigation.goTo(station)}
      />
    </group>
  )
}
