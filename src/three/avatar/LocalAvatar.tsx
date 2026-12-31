import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { dampAngle } from '../../lib/math'
import { EYE_HEIGHT } from '../architecture/plan'
import { director } from '../camera/CameraDirector'
import { AvatarFigure } from './AvatarFigure'
import { LOCAL_LOOK } from './avatarLook'
import { ContactShadow } from './ContactShadow'

const readSpeed = () => director.speed

export function LocalAvatar() {
  const root = useRef<Group>(null)
  const facing = useRef(0)
  const placed = useRef(false)

  useFrame((_, rawDelta) => {
    const group = root.current
    if (!group) return
    const visible = director.avatarVisible
    group.visible = visible
    if (!visible) {
      placed.current = false
      return
    }
    const target = -director.yaw
    facing.current = placed.current ? dampAngle(facing.current, target, 14, Math.min(rawDelta, 0.1)) : target
    placed.current = true
    const eye = director.position
    group.position.set(eye.x, eye.y - EYE_HEIGHT, eye.z)
    group.rotation.y = facing.current
  })

  return (
    <group ref={root} visible={false}>
      <ContactShadow />
      <AvatarFigure look={LOCAL_LOOK} readSpeed={readSpeed} />
    </group>
  )
}
