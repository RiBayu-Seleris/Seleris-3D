import { useEffect, useRef } from 'react'
import { useExperience } from '../state/experience'
import { nearbyInfo } from './nearbyInfo'
import { useT } from './useT'

export function HoverTooltip() {
  const hovered = useExperience((state) => state.hovered)
  const language = useExperience((state) => state.language)
  const element = useRef<HTMLDivElement>(null)
  const t = useT()

  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (element.current) element.current.style.transform = `translate3d(${event.clientX + 16}px, ${event.clientY + 18}px, 0)`
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])

  const info = hovered ? nearbyInfo(hovered, language) : null
  const title = info ? (hovered?.startsWith('portal-') ? `${info.eyebrow} · ${info.title}` : info.title) : ''

  return (
    <div
      ref={element}
      aria-hidden="true"
      className={`glass-panel pointer-events-none fixed top-0 left-0 z-30 rounded-2xl px-3.5 py-2 transition-opacity duration-200 ${
        hovered ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <p className="text-[12.5px] font-medium whitespace-nowrap text-ink">{title}</p>
      <p className="text-[10.5px] tracking-[0.12em] whitespace-nowrap text-muted uppercase">{t('clickToGo')}</p>
    </div>
  )
}
