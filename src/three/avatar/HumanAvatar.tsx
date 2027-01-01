import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { LocomotionInput } from './locomotion/LocomotionState'
import type { Character } from './roster'
import { useHumanRig } from './useHumanRig'

export type MotionReader = (out: LocomotionInput) => boolean

interface HumanAvatarProps {
  readonly character: Character
  readonly readMotion: MotionReader
}

export function HumanAvatar({ character, readMotion }: HumanAvatarProps) {
  const rig = useHumanRig(character)
  const input = useRef<LocomotionInput>({ speed: 0, facing: 0, look: 0, travel: null, turnInPlace: false })

  useFrame((_, delta) => {
    const animate = readMotion(input.current)
    rig.update(delta, input.current, animate)
  })

  return <primitive object={rig.root} />
}
