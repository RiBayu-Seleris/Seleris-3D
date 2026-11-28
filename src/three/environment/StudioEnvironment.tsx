import { Environment, Lightformer } from '@react-three/drei'

export function StudioEnvironment({ resolution }: { resolution: number }) {
  return (
    <Environment frames={1} resolution={resolution} environmentIntensity={0.62}>
      <color attach="background" args={['#cfd6dc']} />
      <Lightformer form="rect" intensity={1.5} color="#ffffff" scale={[70, 70, 1]} position={[0, 45, 0]} />
      <Lightformer form="rect" intensity={1.6} color="#fff1dd" scale={[60, 8, 1]} position={[55, 12, 40]} />
      <Lightformer form="rect" intensity={1.1} color="#e4f0ff" scale={[90, 7, 1]} position={[-20, 9, -60]} />
      <Lightformer form="rect" intensity={0.9} color="#eef6ff" scale={[60, 6, 1]} position={[-60, 10, 25]} />
      <Lightformer form="ring" intensity={2.2} color="#ffffff" scale={12} position={[30, 30, -30]} />
      <Lightformer form="rect" intensity={0.45} color="#b9c2c9" scale={[200, 200, 1]} position={[0, -12, 0]} />
    </Environment>
  )
}
