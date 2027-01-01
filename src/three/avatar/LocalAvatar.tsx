import { useFrame } from '@react-three/fiber'
import { Suspense, useMemo, useRef, useState } from 'react'
import type { Group } from 'three'
import { useExperience } from '../../state/experience'
import { guestName } from '../../net/guestName'
import { EYE_HEIGHT } from '../architecture/plan'
import { director } from '../camera/CameraDirector'
import { ContactShadow } from './ContactShadow'
import { HumanAvatar, type MotionReader } from './HumanAvatar'
import { trackLocalMotion } from './localMotion'
import { characterFor } from './roster'

export function LocalAvatar() {
  const root = useRef<Group>(null)
  const [wanted, setWanted] = useState(false)
  const language = useExperience((state) => state.language)
  const character = useMemo(() => characterFor(guestName(language)), [language])

  const readMotion = useMemo<MotionReader>(
    () => (out) => {
      const motion = trackLocalMotion(useExperience.getState().viewMode, director.yaw, director.walking, director.travelSpeed)
      out.speed = director.travelSpeed
      out.facing = motion.facing
      out.look = motion.look
      out.travel = motion.heading
      out.turnInPlace = true
      return director.avatarVisible
    },
    [],
  )

  useFrame(() => {
    const group = root.current
    if (!group) return
    if (!director.avatarVisible) {
      trackLocalMotion(useExperience.getState().viewMode, director.yaw, director.walking, director.travelSpeed)
      group.visible = false
      return
    }
    if (!wanted) setWanted(true)
    const eye = director.position
    group.position.set(eye.x, eye.y - EYE_HEIGHT, eye.z)
    group.visible = true
  })

  return (
    <group ref={root} visible={false}>
      <ContactShadow />
      {wanted ? (
        <Suspense fallback={null}>
          <HumanAvatar character={character} readMotion={readMotion} />
        </Suspense>
      ) : null}
    </group>
  )
}
