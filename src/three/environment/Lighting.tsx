import { useEffect, useMemo, useRef } from 'react'
import { Object3D, type DirectionalLight } from 'three'
import { sunPosition } from '../architecture/plan'

interface LightingProps {
  readonly shadows: boolean
  readonly mapSize: number
}

export function Lighting({ shadows, mapSize }: LightingProps) {
  const sun = useRef<DirectionalLight>(null)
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
  const [x, y, z] = sunPosition()

  return (
    <>
      <hemisphereLight args={['#eef5ff', '#d2c9bd', 0.3]} />
      <primitive object={target} />
      <directionalLight
        ref={sun}
        color="#fff4e4"
        intensity={2.7}
        position={[x, y, z + 6]}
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
