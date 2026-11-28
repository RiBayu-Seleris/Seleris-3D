import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BoxGeometry, Vector3, type Group } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { damp, type Vec3 } from '../../lib/math'
import { useMaterials } from '../materials/MaterialsContext'
import type { MaterialKey } from '../materials/presets'

interface AutomaticDoorProps {
  readonly position: Vec3
  readonly rotationY: number
  readonly width: number
  readonly height: number
  readonly leaf: MaterialKey
  readonly locked?: boolean
  readonly sensorRange?: number
  readonly track?: boolean
}

const STILE = 0.06
const RAIL = 0.07

function leafFrameGeometry(width: number, height: number) {
  const parts = [
    new BoxGeometry(STILE, height, 0.06).translate(-width / 2 + STILE / 2, height / 2, 0),
    new BoxGeometry(STILE, height, 0.06).translate(width / 2 - STILE / 2, height / 2, 0),
    new BoxGeometry(width, RAIL, 0.06).translate(0, RAIL / 2, 0),
    new BoxGeometry(width, RAIL, 0.06).translate(0, height - RAIL / 2, 0),
  ]
  const merged = mergeGeometries(parts, false)
  for (const part of parts) part.dispose()
  return merged
}

export function AutomaticDoor({
  position,
  rotationY,
  width,
  height,
  leaf,
  locked = false,
  sensorRange = 9,
  track = true,
}: AutomaticDoorProps) {
  const library = useMaterials()
  const left = useRef<Group>(null)
  const right = useRef<Group>(null)
  const openness = useRef(0)
  const leafWidth = width / 2
  const geometries = useMemo(
    () => ({
      glass: new BoxGeometry(leafWidth - STILE, height - RAIL, 0.03).translate(0, height / 2, 0),
      frame: leafFrameGeometry(leafWidth, height),
      track: new BoxGeometry(width * 2.04, 0.16, 0.16).translate(0, height + 0.08, 0),
      status: new BoxGeometry(width * 0.42, 0.028, 0.02).translate(0, height - 0.16, 0.07),
    }),
    [height, leafWidth, width],
  )
  useEffect(
    () => () => {
      for (const geometry of Object.values(geometries)) geometry?.dispose()
    },
    [geometries],
  )
  const center = useMemo(
    () => new Vector3(position[0], position[1] + height / 2, position[2]),
    [height, position],
  )

  useFrame(({ camera }, delta) => {
    const distance = camera.position.distanceTo(center)
    const goal = !locked && distance < sensorRange ? 1 : 0
    openness.current = damp(openness.current, goal, goal > openness.current ? 3.4 : 2.2, Math.min(delta, 0.1))
    const shift = leafWidth / 2 + openness.current * (leafWidth - 0.08)
    if (left.current) left.current.position.x = -shift
    if (right.current) right.current.position.x = shift
  })

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      {track ? <mesh geometry={geometries.track} material={library.get('softSilver')} castShadow /> : null}
      <mesh geometry={geometries.status} material={library.get(locked ? 'whiteEmission' : 'cyanEmission')} />
      <group ref={left} position={[-leafWidth / 2, 0, 0]}>
        <mesh geometry={geometries.glass} material={library.get(leaf)} />
        {geometries.frame ? <mesh geometry={geometries.frame} material={library.get('softSilver')} /> : null}
      </group>
      <group ref={right} position={[leafWidth / 2, 0, 0]}>
        <mesh geometry={geometries.glass} material={library.get(leaf)} />
        {geometries.frame ? <mesh geometry={geometries.frame} material={library.get('softSilver')} /> : null}
      </group>
    </group>
  )
}
