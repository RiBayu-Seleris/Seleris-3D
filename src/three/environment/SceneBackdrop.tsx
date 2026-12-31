import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { Color, Fog } from 'three'
import { daylight } from './daylightState'

const FOG_NEAR = 170
const FOG_FAR = 980

export function SceneBackdrop() {
  const background = useMemo(() => new Color('#e9eff4'), [])
  const fog = useMemo(() => new Fog('#e6edf2', FOG_NEAR, FOG_FAR), [])
  useFrame((state) => {
    if (state.scene.background !== background) state.scene.background = background
    if (state.scene.fog !== fog) state.scene.fog = fog
    if (!daylight.ready) return
    background.copy(daylight.horizon)
    fog.color.copy(daylight.fog)
  })
  return null
}
