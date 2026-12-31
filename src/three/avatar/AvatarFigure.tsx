import { useExperience } from '../../state/experience'
import { type AvatarLook, useAvatarMaterials } from './avatarLook'
import { useAvatarGait } from './useAvatarGait'

const LIMB_CAPS = 6
const LIMB_SIDES = 14
const VISOR_ARC = 1.9
const VISOR_FRONT = Math.PI * 1.5 - VISOR_ARC / 2

interface AvatarFigureProps {
  readonly look: AvatarLook
  readonly readSpeed: () => number
}

export function AvatarFigure({ look, readSpeed }: AvatarFigureProps) {
  const lite = useExperience((state) => state.quality === 'low')
  const materials = useAvatarMaterials(look, lite)
  const joints = useAvatarGait(readSpeed)

  const leg = (side: -1 | 1) => (
    <group ref={side < 0 ? joints.leftHip : joints.rightHip} position={[side * 0.095, 0.93, 0]}>
      <mesh material={materials.suit} position={[0, -0.22, 0]}>
        <capsuleGeometry args={[0.072, 0.32, LIMB_CAPS, LIMB_SIDES]} />
      </mesh>
      <group ref={side < 0 ? joints.leftKnee : joints.rightKnee} position={[0, -0.44, 0]}>
        <mesh material={materials.suit} position={[0, -0.2, 0]}>
          <capsuleGeometry args={[0.06, 0.32, LIMB_CAPS, LIMB_SIDES]} />
        </mesh>
        <mesh material={materials.trim} position={[0, -0.43, -0.045]} rotation={[Math.PI / 2, 0, 0]} scale={[1.05, 1, 0.8]}>
          <capsuleGeometry args={[0.052, 0.13, LIMB_CAPS, LIMB_SIDES]} />
        </mesh>
        <mesh material={materials.sole} position={[0, -0.468, -0.045]} rotation={[Math.PI / 2, 0, 0]} scale={[1.08, 1.02, 0.28]}>
          <capsuleGeometry args={[0.052, 0.13, LIMB_CAPS, LIMB_SIDES]} />
        </mesh>
      </group>
    </group>
  )

  const arm = (side: -1 | 1) => (
    <group ref={side < 0 ? joints.leftShoulder : joints.rightShoulder} position={[side * 0.215, 0.42, 0]}>
      <mesh material={materials.suit} position={[0, -0.16, 0]}>
        <capsuleGeometry args={[0.052, 0.22, LIMB_CAPS, LIMB_SIDES]} />
      </mesh>
      <group ref={side < 0 ? joints.leftElbow : joints.rightElbow} position={[0, -0.31, 0]}>
        <mesh material={materials.suit} position={[0, -0.14, 0]}>
          <capsuleGeometry args={[0.045, 0.2, LIMB_CAPS, LIMB_SIDES]} />
        </mesh>
        <mesh material={materials.trim} position={[0, -0.235, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.046, 0.009, 6, 18]} />
        </mesh>
        <mesh material={materials.shell} position={[0, -0.3, 0]} scale={[0.85, 1.1, 0.75]}>
          <sphereGeometry args={[0.048, 16, 12]} />
        </mesh>
      </group>
    </group>
  )

  return (
    <group ref={joints.body}>
      {leg(-1)}
      {leg(1)}
      <mesh material={materials.suit} position={[0, 0.95, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.78]}>
        <capsuleGeometry args={[0.105, 0.13, LIMB_CAPS, LIMB_SIDES]} />
      </mesh>
      <group ref={joints.torso} position={[0, 1, 0]}>
        <mesh material={materials.suit} position={[0, 0.27, 0]} scale={[1, 1, 0.7]}>
          <capsuleGeometry args={[0.165, 0.3, 8, 20]} />
        </mesh>
        <mesh material={materials.trim} position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.72, 1]}>
          <torusGeometry args={[0.152, 0.016, 8, 32]} />
        </mesh>
        <mesh material={materials.trim} position={[0, 0.47, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.8, 1]}>
          <torusGeometry args={[0.07, 0.018, 8, 24]} />
        </mesh>
        <mesh material={materials.accent} position={[0.075, 0.36, -0.118]}>
          <circleGeometry args={[0.018, 20]} />
        </mesh>
        <mesh material={materials.shell} position={[0, 0.52, 0]}>
          <cylinderGeometry args={[0.042, 0.048, 0.09, 16]} />
        </mesh>
        {arm(-1)}
        {arm(1)}
        <group ref={joints.head} position={[0, 0.6, 0]}>
          <mesh material={materials.shell} position={[0, 0.08, 0]} scale={[0.92, 1.06, 1]}>
            <sphereGeometry args={[0.115, 32, 24]} />
          </mesh>
          <mesh material={materials.visor} position={[0, 0.08, 0]} scale={[0.94, 1.08, 1.02]}>
            <sphereGeometry args={[0.116, 32, 12, VISOR_FRONT, VISOR_ARC, 1.22, 0.55]} />
          </mesh>
          <mesh material={materials.accent} position={[0, 0.08, 0]} scale={[0.95, 1.06, 1.03]}>
            <sphereGeometry args={[0.1165, 32, 2, VISOR_FRONT, VISOR_ARC, 1.77, 0.018]} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
