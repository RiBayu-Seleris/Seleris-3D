import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import type { Group } from 'three'
import { damp } from '../../lib/math'

export interface AvatarJoints {
  readonly body: RefObject<Group | null>
  readonly torso: RefObject<Group | null>
  readonly head: RefObject<Group | null>
  readonly leftHip: RefObject<Group | null>
  readonly rightHip: RefObject<Group | null>
  readonly leftKnee: RefObject<Group | null>
  readonly rightKnee: RefObject<Group | null>
  readonly leftShoulder: RefObject<Group | null>
  readonly rightShoulder: RefObject<Group | null>
  readonly leftElbow: RefObject<Group | null>
  readonly rightElbow: RefObject<Group | null>
}

const WALK_REFERENCE = 2.6
const STRIDE_PER_METER = 2.1
const IDLE_ARM_DROP = 0.08

export function useAvatarGait(readSpeed: () => number): AvatarJoints {
  const body = useRef<Group>(null)
  const torso = useRef<Group>(null)
  const head = useRef<Group>(null)
  const leftHip = useRef<Group>(null)
  const rightHip = useRef<Group>(null)
  const leftKnee = useRef<Group>(null)
  const rightKnee = useRef<Group>(null)
  const leftShoulder = useRef<Group>(null)
  const rightShoulder = useRef<Group>(null)
  const leftElbow = useRef<Group>(null)
  const rightElbow = useRef<Group>(null)
  const phase = useRef(0)
  const blend = useRef(0)
  const clock = useRef(0)

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    const speed = readSpeed()
    clock.current += delta
    blend.current = damp(blend.current, Math.min(speed / WALK_REFERENCE, 1.6), 8, delta)
    phase.current += speed * STRIDE_PER_METER * delta
    const amount = blend.current
    const swing = Math.sin(phase.current)
    const lift = Math.max(0, Math.sin(phase.current + Math.PI / 2))
    const counterLift = Math.max(0, Math.sin(phase.current - Math.PI / 2))
    const legSwing = 0.48 * Math.min(amount, 1.2)
    const armSwing = 0.42 * Math.min(amount, 1.2)
    const breathe = Math.sin(clock.current * 1.7) * 0.006 * (1 - Math.min(amount, 1))

    if (body.current) body.current.position.y = Math.abs(Math.cos(phase.current)) * 0.035 * Math.min(amount, 1)
    if (torso.current) {
      torso.current.rotation.x = -0.06 * Math.min(amount, 1.4)
      torso.current.rotation.y = swing * 0.07 * Math.min(amount, 1)
      torso.current.scale.y = 1 + breathe
    }
    if (head.current) head.current.rotation.y = -swing * 0.05 * Math.min(amount, 1)
    if (leftHip.current) leftHip.current.rotation.x = swing * legSwing
    if (rightHip.current) rightHip.current.rotation.x = -swing * legSwing
    if (leftKnee.current) leftKnee.current.rotation.x = -lift * 0.75 * Math.min(amount, 1.2)
    if (rightKnee.current) rightKnee.current.rotation.x = -counterLift * 0.75 * Math.min(amount, 1.2)
    if (leftShoulder.current) {
      leftShoulder.current.rotation.x = -swing * armSwing
      leftShoulder.current.rotation.z = -IDLE_ARM_DROP
    }
    if (rightShoulder.current) {
      rightShoulder.current.rotation.x = swing * armSwing
      rightShoulder.current.rotation.z = IDLE_ARM_DROP
    }
    if (leftElbow.current) leftElbow.current.rotation.x = 0.18 + Math.max(0, -swing) * 0.4 * Math.min(amount, 1)
    if (rightElbow.current) rightElbow.current.rotation.x = 0.18 + Math.max(0, swing) * 0.4 * Math.min(amount, 1)
  })

  return { body, torso, head, leftHip, rightHip, leftKnee, rightKnee, leftShoulder, rightShoulder, leftElbow, rightElbow }
}
