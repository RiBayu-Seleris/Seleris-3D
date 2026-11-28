import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { useLoading } from '../state/loading'

function nextFrames(count: number): Promise<void> {
  return new Promise((resolve) => {
    let remaining = count
    const step = () => {
      remaining -= 1
      if (remaining <= 0) resolve()
      else requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  })
}

export function SceneReady({ onReady }: { onReady: () => void }) {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const camera = useThree((state) => state.camera)

  useEffect(() => {
    let cancelled = false
    const loading = useLoading.getState()
    loading.complete('typography')
    loading.complete('architecture')
    const finish = async () => {
      try {
        await gl.compileAsync(scene, camera)
      } catch {
        await nextFrames(1)
      }
      if (cancelled) return
      useLoading.getState().complete('materials')
      gl.shadowMap.autoUpdate = true
      await nextFrames(4)
      if (cancelled) return
      if (gl.shadowMap.enabled) {
        gl.shadowMap.autoUpdate = false
        gl.shadowMap.needsUpdate = true
      }
      useLoading.getState().complete('lighting')
      onReady()
    }
    void finish()
    return () => {
      cancelled = true
    }
  }, [camera, gl, onReady, scene])

  return null
}
