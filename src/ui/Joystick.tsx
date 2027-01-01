import { useEffect, useRef, type PointerEvent } from 'react'
import { useExperience } from '../state/experience'
import { setStick } from '../state/walkInput'
import { useMediaQuery } from './useMediaQuery'
import { useT } from './useT'

const RADIUS = 40
const DEAD_ZONE = 0.14
const SPRINT_REACH = 1.45

export function Joystick() {
  const phase = useExperience((state) => state.phase)
  const overlay = useExperience((state) => state.overlay)
  const welcomeOpen = useExperience((state) => state.welcomeOpen)
  const coarse = useMediaQuery('(pointer: coarse)')
  const t = useT()
  const knob = useRef<HTMLSpanElement>(null)
  const active = useRef<number | null>(null)
  const center = useRef({ x: 0, y: 0 })
  const visible = coarse && phase === 'atrium' && overlay === 'none' && !welcomeOpen

  useEffect(() => {
    if (visible) return
    active.current = null
    setStick(0, 0)
  }, [visible])

  if (!visible) return null

  const update = (clientX: number, clientY: number) => {
    let dx = clientX - center.current.x
    let dy = clientY - center.current.y
    const distance = Math.hypot(dx, dy)
    const sprint = distance > RADIUS * SPRINT_REACH
    knob.current?.classList.toggle('scale-110', sprint)
    if (distance > RADIUS) {
      dx = (dx / distance) * RADIUS
      dy = (dy / distance) * RADIUS
    }
    if (knob.current) knob.current.style.transform = `translate3d(${dx}px, ${dy}px, 0)`
    const x = dx / RADIUS
    const y = dy / RADIUS
    if (Math.hypot(x, y) < DEAD_ZONE) setStick(0, 0)
    else setStick(-y, x, sprint)
  }

  const release = () => {
    active.current = null
    setStick(0, 0)
    knob.current?.classList.remove('scale-110')
    if (knob.current) knob.current.style.transform = 'translate3d(0, 0, 0)'
  }

  const press = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    active.current = event.pointerId
    const rect = event.currentTarget.getBoundingClientRect()
    center.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    update(event.clientX, event.clientY)
  }

  return (
    <div
      role="group"
      aria-label={t('joystick')}
      onPointerDown={press}
      onPointerMove={(event) => {
        if (active.current === event.pointerId) update(event.clientX, event.clientY)
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      className="glass-panel fixed bottom-[6.4rem] left-5 z-30 grid h-[116px] w-[116px] touch-none place-items-center rounded-full select-none sm:bottom-[7.2rem] short:bottom-[5.6rem]! short:h-[96px]! short:w-[96px]!"
    >
      <span className="pointer-events-none absolute inset-3 rounded-full border border-line" />
      <span className="pointer-events-none absolute top-2 text-[9px] text-muted">▲</span>
      <span className="pointer-events-none absolute bottom-2 text-[9px] text-muted">▼</span>
      <span
        ref={knob}
        className="pointer-events-none block h-12 w-12 rounded-full bg-navy shadow-[0_8px_20px_-8px_rgba(25,82,121,0.9)]"
      />
    </div>
  )
}
