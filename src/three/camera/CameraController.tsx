import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef } from 'react'
import type { PerspectiveCamera } from 'three'
import type { GalleryId } from '../../content/galleries'
import { useExperience } from '../../state/experience'
import { readWalkInput, type WalkAxes } from '../../state/walkInput'
import { director } from './CameraDirector'
import { galleryAt } from '../architecture/galleries'
import { detectNearby } from './nearby'
import { walkLevel } from './walkArea'
import { isSeat } from '../hq/stations'
import type { StationId } from './SceneCameraConfig'

function seatedAt(station: StationId, destination: StationId | null): boolean {
  return destination === null && isSeat(station)
}
import { STATIONS } from './stations'

function canLook(): boolean {
  const state = useExperience.getState()
  return (state.phase === 'atrium' || state.phase === 'intro' || state.phase === 'outside') && state.overlay === 'none'
}

export function CameraController() {
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const gl = useThree((state) => state.gl)
  const events = useThree((state) => state.events)
  const hoverClock = useRef(0)
  const axes = useRef<WalkAxes>({ forward: 0, strafe: 0, turn: 0, pitch: 0, sprint: false })
  const nearbyClock = useRef(0)

  useLayoutEffect(() => {
    if (useExperience.getState().phase === 'loading') director.place(STATIONS['exterior-establishing'])
    director.attach(camera)
  }, [camera])

  useEffect(() => {
    const element = gl.domElement
    let dragging = false
    let pointer = -1
    let lastX = 0
    let lastY = 0
    const down = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      dragging = true
      pointer = event.pointerId
      lastX = event.clientX
      lastY = event.clientY
    }
    const move = (event: PointerEvent) => {
      const state = useExperience.getState()
      if (event.pointerType === 'mouse' && !state.reducedMotion) {
        const rect = element.getBoundingClientRect()
        director.setParallax(
          ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1,
          ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1,
        )
      }
      if (!dragging || event.pointerId !== pointer) return
      if (canLook()) director.look(event.clientX - lastX, event.clientY - lastY)
      lastX = event.clientX
      lastY = event.clientY
    }
    const up = (event: PointerEvent) => {
      if (event.pointerId === pointer) dragging = false
    }
    const leave = () => director.setParallax(0, 0)
    const wheel = (event: WheelEvent) => {
      event.preventDefault()
      if (event.ctrlKey || !canLook()) return
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 120 : 1
      const dx = Math.max(-40, Math.min(40, event.deltaX * scale))
      const dy = Math.max(-40, Math.min(40, event.deltaY * scale))
      const state = useExperience.getState()
      if (
        state.phase === 'atrium' &&
        state.mode === 'free' &&
        !director.walking &&
        !director.locked &&
        !seatedAt(state.station, state.destination)
      ) {
        director.startWalk()
        state.beginWalking()
      }
      director.look(-dx, -dy)
    }
    element.addEventListener('wheel', wheel, { passive: false })
    element.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    document.addEventListener('pointerleave', leave)
    return () => {
      element.removeEventListener('wheel', wheel)
      element.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      document.removeEventListener('pointerleave', leave)
    }
  }, [gl])

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.1)
    const experience = useExperience.getState()
    const input = readWalkInput(axes.current)
    const active = experience.phase === 'atrium' && experience.overlay === 'none'
    const moving = Math.abs(input.forward) > 0.04 || Math.abs(input.strafe) > 0.04
    const looking = input.turn !== 0 || input.pitch !== 0
    const seated = seatedAt(experience.station, experience.destination)
    if (active && !director.locked && (moving || (looking && experience.mode === 'free' && !seated)) && !director.walking) {
      director.startWalk()
      experience.beginWalking()
    }
    if (active && looking && !director.walking) director.lookRate(input.turn, input.pitch, step)
    if (active && (moving || looking)) {
      hoverClock.current += step
      if (hoverClock.current > 0.12) {
        hoverClock.current = 0
        events.update?.()
      }
    }
    if (active && director.walking) {
      director.walk(step, input)
      nearbyClock.current += step
      if (nearbyClock.current > 0.15) {
        nearbyClock.current = 0
        const [x, z] = director.groundPosition()
        const y = director.position.y
        const near = detectNearby(x, z, director.yaw, walkLevel(y))
        if (near !== experience.nearby) experience.setNearby(near)
        const room = galleryAt(x, z, y)
        if (room) experience.activateGallery(room.id)
        if (near?.startsWith('portal-')) experience.activateGallery(near.slice(7) as GalleryId)
      }
    }
    director.update(step, state.size.width / Math.max(state.size.height, 1))
  })

  return null
}
