import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import type { PeerPose } from '../../net/interpolation'
import { peerEntry, usePeerDirectory } from '../../net/peers'
import { director } from '../camera/CameraDirector'
import { AvatarFigure } from './AvatarFigure'
import { guestLook } from './avatarLook'
import { ContactShadow } from './ContactShadow'

const PERSONAL_SPACE = 1.1
const STEP_ASIDE = 1.7

function RemoteAvatar({ id }: { id: string }) {
  const root = useRef<Group>(null)
  const pose = useRef<PeerPose>({ x: 0, y: 0, z: 0, yaw: 0, speed: 0 })
  const look = useMemo(() => guestLook(id), [id])
  const name = peerEntry(id)?.name ?? ''
  const readSpeed = useMemo(() => () => pose.current.speed, [])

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
    group.rotation.y = -pose.current.yaw
  })

  return (
    <group ref={root} visible={false}>
      <ContactShadow />
      <AvatarFigure look={look} readSpeed={readSpeed} />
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
