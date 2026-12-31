import { useEffect, useMemo } from 'react'
import { Color, MeshPhysicalMaterial, MeshStandardMaterial } from 'three'

export interface AvatarLook {
  readonly suit: string
  readonly trim: string
  readonly accent: string
  readonly skin: string
}

export const LOCAL_LOOK: AvatarLook = { suit: '#1f4f73', trim: '#e9eef2', accent: '#16b5d8', skin: '#f3f5f7' }

const GUEST_SUITS = ['#2f5d50', '#5b4a7a', '#7a4f3a', '#3d5a80', '#6b6f2f', '#7a3d55', '#2e4a5f', '#55606b']

export function guestLook(seed: string): AvatarLook {
  let hash = 2166136261
  for (let index = 0; index < seed.length; index += 1) hash = Math.imul(hash ^ seed.charCodeAt(index), 16777619)
  const suit = GUEST_SUITS[Math.abs(hash) % GUEST_SUITS.length]
  return { suit, trim: '#e9eef2', accent: '#7fdcf5', skin: '#f3f5f7' }
}

export interface AvatarMaterials {
  readonly suit: MeshPhysicalMaterial
  readonly trim: MeshPhysicalMaterial
  readonly shell: MeshPhysicalMaterial
  readonly visor: MeshPhysicalMaterial
  readonly accent: MeshStandardMaterial
  readonly sole: MeshStandardMaterial
}

function createMaterials(look: AvatarLook, lite: boolean): AvatarMaterials {
  const rich = lite ? 0 : 1
  return {
    suit: new MeshPhysicalMaterial({
      color: look.suit,
      roughness: 0.78,
      metalness: 0,
      sheen: 0.6 * rich,
      sheenRoughness: 0.55,
      sheenColor: new Color(look.suit).lerp(new Color('#ffffff'), 0.35),
    }),
    trim: new MeshPhysicalMaterial({ color: look.trim, roughness: 0.55, metalness: 0, sheen: 0.3 * rich, sheenRoughness: 0.6 }),
    shell: new MeshPhysicalMaterial({ color: look.skin, roughness: 0.32, metalness: 0, clearcoat: 0.6 * rich, clearcoatRoughness: 0.25 }),
    visor: new MeshPhysicalMaterial({ color: '#0d1b26', roughness: 0.12, metalness: 0.2, clearcoat: rich, clearcoatRoughness: 0.05 }),
    accent: new MeshStandardMaterial({ color: look.accent, emissive: look.accent, emissiveIntensity: 0.9, roughness: 0.4 }),
    sole: new MeshStandardMaterial({ color: '#20262c', roughness: 0.85 }),
  }
}

export function useAvatarMaterials(look: AvatarLook, lite: boolean): AvatarMaterials {
  const materials = useMemo(() => createMaterials(look, lite), [look, lite])
  useEffect(
    () => () => {
      for (const material of Object.values(materials)) material.dispose()
    },
    [materials],
  )
  return materials
}
