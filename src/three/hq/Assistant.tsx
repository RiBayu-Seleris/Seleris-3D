import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  MeshBasicMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Group,
  type Mesh,
} from 'three'
import { useAssistant } from '../../state/assistant'
import { useExperience } from '../../state/experience'
import { navigation } from '../../state/navigation'
import { Hotspot } from '../components/Hotspot'
import { ASSISTANT_HOME } from './layout'
import { isSeat } from './stations'

const HOME = new Vector3(ASSISTANT_HOME.x, 1.45, ASSISTANT_HOME.z)

export function Assistant() {
  const group = useRef<Group>(null)
  const float = useRef<Group>(null)
  const ringA = useRef<Mesh>(null)
  const ringB = useRef<Mesh>(null)
  const glow = useRef<Mesh>(null)
  const velocity = useRef(new Vector3())
  const scratch = useMemo(() => ({ goal: new Vector3(), offset: new Vector3() }), [])
  const parts = useMemo(() => {
    const light = new CircleGeometry(0.6, 48)
    light.rotateX(-Math.PI / 2)
    return {
      core: new SphereGeometry(0.12, 32, 16),
      shell: new SphereGeometry(0.25, 32, 16),
      body: new CylinderGeometry(0.21, 0.02, 0.95, 32, 1, true),
      ringA: new TorusGeometry(0.42, 0.007, 8, 96),
      ringB: new TorusGeometry(0.33, 0.006, 8, 96),
      light,
      coreMaterial: new MeshBasicMaterial({ color: new Color('#a6f4ff').multiplyScalar(2.4), toneMapped: false }),
      shellMaterial: new MeshBasicMaterial({
        color: '#7fe9ff',
        transparent: true,
        opacity: 0.18,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
      bodyMaterial: new MeshBasicMaterial({
        color: '#4fd8ff',
        transparent: true,
        opacity: 0.14,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
      }),
      ringMaterial: new MeshBasicMaterial({ color: new Color('#4fd8ff').multiplyScalar(1.7), toneMapped: false }),
      lightMaterial: new MeshBasicMaterial({
        color: '#4fd8ff',
        transparent: true,
        opacity: 0.2,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    }
  }, [])

  useEffect(
    () => () => {
      for (const part of Object.values(parts)) part.dispose()
    },
    [parts],
  )

  useFrame(({ clock, camera }, delta) => {
    const root = group.current
    if (!root) return
    const dt = Math.min(delta, 0.1)
    const assistant = useAssistant.getState()
    const experience = useExperience.getState()
    if (assistant.mode === 'talking' && experience.overlay !== 'assistant') assistant.release()
    if (assistant.mode === 'visiting' && (experience.walking || experience.destination !== null || !isSeat(experience.station))) {
      assistant.release()
    }
    const away = assistant.target && (assistant.mode === 'visiting' || assistant.mode === 'talking')
    const goal = away && assistant.target ? scratch.goal.set(...assistant.target) : scratch.goal.copy(HOME)
    const offset = scratch.offset.copy(goal).sub(root.position)
    const distance = offset.length()
    const speed = Math.min(7, distance * 2.2)
    if (distance > 0.0001) offset.multiplyScalar(speed / distance)
    velocity.current.lerp(offset, 1 - Math.exp(-3.5 * dt))
    root.position.addScaledVector(velocity.current, dt)
    if (assistant.mode === 'visiting' && distance < 0.15) assistant.arrive()
    if (assistant.mode === 'returning' && distance < 0.12) assistant.rest()
    const t = clock.elapsedTime
    root.rotation.y = Math.atan2(camera.position.x - root.position.x, camera.position.z - root.position.z)
    if (float.current) float.current.position.y = Math.sin(t * 1.6) * 0.05
    if (ringA.current) ringA.current.rotation.set(1.2 + Math.sin(t * 0.7) * 0.2, t * 0.9, 0)
    if (ringB.current) ringB.current.rotation.set(-0.9, -t * 1.3, 0.3)
    if (glow.current) glow.current.position.y = 0.02 - root.position.y
  })

  return (
    <group ref={group} position={HOME}>
      <group ref={float}>
        <mesh geometry={parts.core} material={parts.coreMaterial} />
        <mesh geometry={parts.shell} material={parts.shellMaterial} />
        <mesh geometry={parts.body} material={parts.bodyMaterial} position={[0, -0.62, 0]} />
        <mesh ref={ringA} geometry={parts.ringA} material={parts.ringMaterial} />
        <mesh ref={ringB} geometry={parts.ringB} material={parts.ringMaterial} />
      </group>
      <mesh ref={glow} geometry={parts.light} material={parts.lightMaterial} />
      <Hotspot
        id="assistant"
        shape="cylinder"
        position={[0, -0.35, 0]}
        size={[1, 2, 1]}
        onSelect={() => navigation.openOverlay('assistant')}
      />
    </group>
  )
}
