import { Grid, OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, type ComponentRef } from 'react'
import { PMREMGenerator, Vector3, type Group } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { ContactShadow } from '../three/avatar/ContactShadow'
import { HumanAvatar, type MotionReader } from '../three/avatar/HumanAvatar'
import { CHARACTERS, type Character } from '../three/avatar/roster'
import type { PreviewDriver } from './previewDriver'

const LINEUP_Z = -2.6
const FOLLOW_HEIGHT = 1.15

function StudioEnvironment() {
  const gl = useThree((state) => state.gl)
  const target = useMemo(() => {
    const generator = new PMREMGenerator(gl)
    const result = generator.fromScene(new RoomEnvironment(), 0.04)
    generator.dispose()
    return result
  }, [gl])
  useEffect(() => () => target.dispose(), [target])
  return <primitive object={target.texture} attach="environment" />
}

const standStill: MotionReader = (out) => {
  out.speed = 0
  out.facing = Math.PI
  out.look = Math.PI
  out.travel = null
  out.turnInPlace = false
  return true
}

function Lineup() {
  return (
    <>
      {CHARACTERS.map((character, index) => (
        <group key={character.id} position={[(index - 1.5) * 1.5, 0, LINEUP_Z]}>
          <ContactShadow />
          <Suspense fallback={null}>
            <HumanAvatar character={character} readMotion={standStill} />
          </Suspense>
        </group>
      ))}
    </>
  )
}

function Driven({ character, driver }: { character: Character; driver: PreviewDriver }) {
  const root = useRef<Group>(null)
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const camera = useThree((state) => state.camera)
  const direction = useMemo(() => new Vector3(), [])
  const shift = useMemo(() => new Vector3(), [])

  const readMotion = useMemo<MotionReader>(
    () => (out) => {
      out.speed = driver.speed
      out.facing = driver.facing
      out.look = driver.look
      out.travel = driver.travel
      out.turnInPlace = driver.turnInPlace
      return true
    },
    [driver],
  )

  useFrame((_, delta) => {
    const group = root.current
    const orbit = controls.current
    if (!group || !orbit) return
    camera.getWorldDirection(direction)
    driver.update(Math.min(delta, 0.1), Math.atan2(direction.x, -direction.z))
    group.position.set(driver.position.x, 0, driver.position.z)
    shift.set(driver.position.x, FOLLOW_HEIGHT, driver.position.z).sub(orbit.target)
    orbit.target.add(shift)
    orbit.object.position.add(shift)
    orbit.update()
  })

  return (
    <>
      <group ref={root}>
        <ContactShadow />
        <Suspense fallback={null}>
          <HumanAvatar key={character.id} character={character} readMotion={readMotion} />
        </Suspense>
      </group>
      <OrbitControls
        ref={controls}
        enablePan={false}
        enableDamping
        minDistance={1.6}
        maxDistance={9}
        minPolarAngle={0.35}
        maxPolarAngle={1.52}
        target={[0, FOLLOW_HEIGHT, 2]}
      />
    </>
  )
}

export function PreviewStage({ character, driver }: { character: Character; driver: PreviewDriver }) {
  return (
    <>
      <color attach="background" args={['#e9eef2']} />
      <fog attach="fog" args={['#e9eef2', 14, 34]} />
      <StudioEnvironment />
      <hemisphereLight args={['#eef5ff', '#d2c9bd', 0.45]} />
      <directionalLight position={[3.5, 7, 5]} intensity={2.1} color="#fff4e4" />
      <directionalLight position={[-5, 3, -4]} intensity={0.5} color="#cfe0ff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[16, 64]} />
        <meshStandardMaterial color="#dfe5ea" roughness={0.85} />
      </mesh>
      <Grid
        position={[0, 0.004, 0]}
        args={[32, 32]}
        cellSize={0.5}
        sectionSize={2}
        cellColor="#c6d0d8"
        sectionColor="#9fb0bd"
        fadeDistance={26}
        infiniteGrid={false}
      />
      <Lineup />
      <Driven character={character} driver={driver} />
    </>
  )
}
