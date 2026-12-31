import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { BackSide, Color, ShaderMaterial, Vector3 } from 'three'
import { sunPosition } from '../architecture/plan'
import { daylight } from './daylightState'

const DISC_REFERENCE = 2.7

const vertexShader = `
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

const fragmentShader = `
uniform vec3 zenith;
uniform vec3 horizon;
uniform vec3 ground;
uniform vec3 sunDirection;
uniform vec3 sunColor;
varying vec3 vWorld;
void main() {
  vec3 direction = normalize(vWorld - cameraPosition);
  float height = direction.y;
  vec3 color = mix(horizon, zenith, pow(smoothstep(0.0, 1.0, max(height, 0.0)), 0.6));
  color = mix(color, ground, smoothstep(0.0, -0.12, height));
  float sun = max(dot(direction, sunDirection), 0.0);
  color += sunColor * (pow(sun, 18.0) * 0.18 + pow(sun, 900.0) * 0.9);
  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

export function SkyDome() {
  const material = useMemo(() => {
    const [x, y, z] = sunPosition()
    return new ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        zenith: { value: new Color('#86b2d8') },
        horizon: { value: new Color('#e4ecf2') },
        ground: { value: new Color('#e3e8ec') },
        sunDirection: { value: new Vector3(x, y, z).normalize() },
        sunColor: { value: new Color('#fff3df') },
      },
    })
  }, [])
  useEffect(() => () => material.dispose(), [material])
  useFrame(() => {
    if (!daylight.ready) return
    const uniforms = material.uniforms
    ;(uniforms.zenith.value as Color).copy(daylight.zenith)
    ;(uniforms.horizon.value as Color).copy(daylight.horizon)
    ;(uniforms.ground.value as Color).copy(daylight.ground)
    ;(uniforms.sunDirection.value as Vector3).copy(daylight.direction)
    ;(uniforms.sunColor.value as Color).copy(daylight.lightColor).multiplyScalar(Math.min(daylight.lightIntensity / DISC_REFERENCE, 1))
  })
  return (
    <mesh material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[1500, 48, 24]} />
    </mesh>
  )
}
