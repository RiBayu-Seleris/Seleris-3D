import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Object3D, type DirectionalLight, type HemisphereLight } from 'three'
import { daylight } from './daylightState'

interface LightingProps {
  readonly shadows: boolean
  readonly mapSize: number
}

const LIGHT_DISTANCE = 150

export function Lighting({ shadows, mapSize }: LightingProps) {
  const sun = useRef<DirectionalLight>(null)
  const sky = useRef<HemisphereLight>(null)
  const appliedVersion = useRef(-1)
  useEffect(() => {
    const shadow = sun.current?.shadow
    if (!shadow?.map) return
    shadow.map.dispose()
    shadow.map = null
  }, [mapSize])
  const target = useMemo(() => {
    const object = new Object3D()
    object.position.set(0, 0, 6)
    return object
  }, [])

  useFrame((state) => {
    const light = sun.current
    const hemisphere = sky.current
    if (!light || !hemisphere || !daylight.ready) return
    light.color.copy(daylight.lightColor)
    light.intensity = daylight.lightIntensity
    hemisphere.color.copy(daylight.hemiSky)
    hemisphere.groundColor.copy(daylight.hemiGround)
    hemisphere.intensity = daylight.hemiIntensity
    if (appliedVersion.current === daylight.directionVersion) return
    appliedVersion.current = daylight.directionVersion
    light.position.copy(target.position).addScaledVector(daylight.direction, LIGHT_DISTANCE)
    light.updateMatrixWorld()
    state.gl.shadowMap.needsUpdate = true
  })

  return (
    <>
      <hemisphereLight ref={sky} args={['#eef5ff', '#d2c9bd', 0.3]} />
      <primitive object={target} />
      <directionalLight
        ref={sun}
        color="#fff4e4"
        intensity={2.7}
        position={[0, 100, 0]}
        target={target}
        castShadow={shadows}
        shadow-mapSize={[mapSize, mapSize]}
        shadow-bias={-0.00035}
        shadow-normalBias={0.035}
        shadow-radius={3}
        shadow-camera-left={-58}
        shadow-camera-right={58}
        shadow-camera-top={58}
        shadow-camera-bottom={-58}
        shadow-camera-near={10}
        shadow-camera-far={320}
      />
    </>
  )
}
