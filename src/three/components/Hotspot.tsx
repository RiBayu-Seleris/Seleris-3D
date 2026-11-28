import type { ThreeEvent } from '@react-three/fiber'
import { useExperience } from '../../state/experience'
import type { Vec3 } from '../../lib/math'

interface HotspotProps {
  readonly id: string
  readonly position: Vec3
  readonly rotationY?: number
  readonly size: Vec3
  readonly shape?: 'box' | 'cylinder'
  readonly onSelect: () => void
}

function active(): boolean {
  const state = useExperience.getState()
  return state.phase === 'atrium' && state.overlay === 'none' && state.destination === null
}

export function Hotspot({ id, position, rotationY = 0, size, shape = 'box', onSelect }: HotspotProps) {
  const setHovered = useExperience((state) => state.setHovered)
  const enter = (event: ThreeEvent<PointerEvent>) => {
    if (!active()) return
    event.stopPropagation()
    setHovered(id)
    document.body.style.cursor = 'pointer'
  }
  const leave = () => {
    if (useExperience.getState().hovered === id) setHovered(null)
    document.body.style.cursor = ''
  }
  const click = (event: ThreeEvent<MouseEvent>) => {
    if (!active() || event.delta > 6) return
    event.stopPropagation()
    document.body.style.cursor = ''
    onSelect()
  }
  return (
    <mesh
      visible={false}
      position={[position[0], position[1], position[2]]}
      rotation={[0, rotationY, 0]}
      onPointerOver={enter}
      onPointerOut={leave}
      onClick={click}
    >
      {shape === 'box' ? (
        <boxGeometry args={[size[0], size[1], size[2]]} />
      ) : (
        <cylinderGeometry args={[size[0] / 2, size[0] / 2, size[1], 24]} />
      )}
    </mesh>
  )
}
