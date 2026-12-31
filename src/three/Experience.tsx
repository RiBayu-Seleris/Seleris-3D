import { PerformanceMonitor, StatsGl } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { NeutralToneMapping } from 'three'
import { PERF_OVERLAY } from '../lib/debugFlags'
import { QUALITY, lowerTier, type QualitySettings } from '../lib/quality'
import { PORTRAIT_BLOCK_QUERY } from '../lib/orientation'
import { IS_HQ } from '../lib/variant'
import { useMediaQuery } from '../ui/useMediaQuery'
import { useExperience } from '../state/experience'
import { LocalAvatar } from './avatar/LocalAvatar'
import { RemoteAvatars } from './avatar/RemoteAvatars'
import { CameraController } from './camera/CameraController'
import { HQScene } from './hq/HQScene'
import { DaylightDriver } from './environment/DaylightDriver'
import { Effects } from './environment/Effects'
import { SceneBackdrop } from './environment/SceneBackdrop'
import { Lighting } from './environment/Lighting'
import { SkyDome } from './environment/SkyDome'
import { StudioEnvironment } from './environment/StudioEnvironment'
import { MaterialsContext } from './materials/MaterialsContext'
import { MaterialLibrary } from './materials/presets'
import { SceneReady } from './SceneReady'
import { Museum } from './scenes/Museum'

function ContextWatch() {
  const gl = useThree((state) => state.gl)
  const setContextLost = useExperience((state) => state.setContextLost)
  useEffect(() => {
    const canvas = gl.domElement
    const lost = (event: Event) => {
      event.preventDefault()
      setContextLost(true)
    }
    const restored = () => setContextLost(false)
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
    }
  }, [gl, setContextLost])
  return null
}

function QualityGuard() {
  const phase = useExperience((state) => state.phase)
  const quality = useExperience((state) => state.quality)
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (phase === 'loading' || armed || quality === 'low') return
    const timer = window.setTimeout(() => setArmed(true), 7000)
    return () => window.clearTimeout(timer)
  }, [armed, phase, quality])
  if (!armed) return null
  return (
    <PerformanceMonitor
      flipflops={1}
      onDecline={() => {
        const state = useExperience.getState()
        if (state.quality !== 'low') state.setQuality(lowerTier(state.quality))
        setArmed(false)
      }}
    />
  )
}

function ShadowRefresh({ signature }: { signature: string }) {
  const pending = useRef(false)
  useEffect(() => {
    pending.current = true
  }, [signature])
  useFrame((state) => {
    if (!pending.current) return
    pending.current = false
    state.gl.shadowMap.needsUpdate = true
  })
  return null
}

interface SceneProps {
  readonly settings: QualitySettings
  readonly fixed: QualitySettings
  readonly onReady: () => void
}

function Scene({ settings, fixed, onReady }: SceneProps) {
  const gl = useThree((state) => state.gl)
  const library = useMemo(
    () => new MaterialLibrary(fixed.textureSize, gl.capabilities.getMaxAnisotropy()),
    [gl, fixed.textureSize],
  )
  useEffect(() => () => library.dispose(), [library])
  return (
    <MaterialsContext.Provider value={library}>
      <DaylightDriver />
      <SceneBackdrop />
      <SkyDome />
      <StudioEnvironment resolution={fixed.environmentResolution} />
      <Lighting shadows={settings.shadows} mapSize={settings.shadowMapSize} />
      <ShadowRefresh signature={`${settings.shadows}-${settings.shadowMapSize}`} />
      <CameraController />
      <ContextWatch />
      <QualityGuard />
      <Suspense fallback={null}>
        {IS_HQ ? <HQScene settings={settings} /> : <Museum settings={settings} />}
        <SceneReady onReady={onReady} />
      </Suspense>
      <LocalAvatar />
      <RemoteAvatars />
      {PERF_OVERLAY ? <StatsGl className="fixed! top-auto! bottom-2! left-2!" /> : null}
      <Effects settings={settings} />
    </MaterialsContext.Provider>
  )
}

export default function Experience({ onReady }: { onReady: () => void }) {
  const quality = useExperience((state) => state.quality)
  const settings = QUALITY[quality]
  const [fixed] = useState(settings)
  const paused = useMediaQuery(PORTRAIT_BLOCK_QUERY)
  return (
    <Canvas
      frameloop={paused ? 'never' : 'always'}
      className="absolute! inset-0"
      style={{ touchAction: 'none' }}
      shadows={fixed.shadows ? 'percentage' : false}
      dpr={settings.dpr}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      camera={{ fov: 30, near: 0.1, far: 1800, position: [62, 31, 132] }}
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping
        gl.toneMappingExposure = 1
      }}
    >
      <Scene settings={settings} fixed={fixed} onReady={onReady} />
    </Canvas>
  )
}
