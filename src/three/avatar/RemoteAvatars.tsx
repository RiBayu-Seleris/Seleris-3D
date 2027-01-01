import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Suspense, useMemo, useRef } from 'react'
import type { Group } from 'three'
import type { PeerPose } from '../../net/interpolation'
import { peerEntry, usePeerDirectory } from '../../net/peers'
import { director } from '../camera/CameraDirector'
import { ContactShadow } from './ContactShadow'
import { HumanAvatar, type MotionReader } from './HumanAvatar'
import { characterFor } from './roster'

const PERSONAL_SPACE = 1.1
const STEP_ASIDE = 1.7
const DETAIL_DISTANCE = 32
const FAR_FRAME_STRIDE = 3
const TRAVEL_SPEED = 0.3

function RemoteAvatar({ id }: { id: string }) {
  const root = useRef<Group>(null)
  const pose = useRef<PeerPose>({ x: 0, y: 0, z: 0, yaw: 0, facing: 0, heading: 0, speed: 0 })
  const frame = useRef(0)
  const name = peerEntry(id)?.name ?? ''
  const character = useMemo(() => characterFor(name || id), [name, id])

  const readMotion = useMemo<MotionReader>(
    () => (out) => {
      const current = pose.current
      out.speed = current.speed
      out.facing = current.facing
      out.look = current.yaw
      out.travel = current.speed > TRAVEL_SPEED ? current.heading : null
      out.turnInPlace = true
      const group = root.current
      if (!group?.visible) return false
      frame.current = (frame.current + 1) % FAR_FRAME_STRIDE
      const eye = director.position
      const near = Math.hypot(group.position.x - eye.x, group.position.z - eye.z) < DETAIL_DISTANCE
      return near || frame.current === 0
    },
    [],
  )

  useFrame(() => {
    const group = root.current
    const entry = peerEntry(id)
    if (!group || !entry) return
    const ready = entry.buffer.sample(performance.now(), pose.current)
    group.visible = ready
    if (!ready) return
    let { x, z } = pose.current
    const eye = director.position
    if (Math.hypot(x - eye.x, z - eye.z) < PERSONAL_SPACE) {
      const side = director.yaw + 0.6
      x = eye.x + Math.sin(side) * STEP_ASIDE
      z = eye.z - Math.cos(side) * STEP_ASIDE
    }
    group.position.set(x, pose.current.y, z)
  })

  return (
    <group ref={root} visible={false}>
      <ContactShadow />
      <Suspense fallback={null}>
        <HumanAvatar character={character} readMotion={readMotion} />
      </Suspense>
      <Html position={[0, 2.05, 0]} center distanceFactor={9} zIndexRange={[20, 0]} pointerEvents="none">
        <span className="glass-panel rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-ink">{name}</span>
      </Html>
    </group>
  )
}

export function RemoteAvatars() {
  const ids = usePeerDirectory((state) => state.ids)
  return (
    <>
      {ids.map((id) => (
        <RemoteAvatar key={id} id={id} />
      ))}
    </>
  )
}
