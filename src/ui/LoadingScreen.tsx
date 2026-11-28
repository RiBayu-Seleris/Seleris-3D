import { useEffect, useRef, useState, type CSSProperties } from 'react'
import loadingMov from '../assets/brand/loading.mov'
import loadingWebm from '../assets/brand/loading.webm'
import { PRODUCTS } from '../content/products'
import { useExperience } from '../state/experience'
import { currentLoadingLabel, loadingProgress, useLoading } from '../state/loading'
import { useT } from './useT'

const OPEN_MS = 1100 + 70
const CLOSE_MS = 700 + 70
const OPEN_EASE = 'ease-[cubic-bezier(.16,1,.3,1)]'
const CLOSE_EASE = 'ease-[cubic-bezier(.6,0,.15,1)]'

type Closing = 'idle' | 'armed' | 'run'

function isReloadKey(event: KeyboardEvent): boolean {
  const plain = !event.shiftKey && !event.altKey
  const f5 = event.key === 'F5' && plain && !event.ctrlKey && !event.metaKey
  const shortcut = plain && (event.ctrlKey || event.metaKey) && (event.key === 'r' || event.key === 'R')
  return f5 || shortcut
}

interface GateLayout {
  readonly horizontal: boolean
  readonly compact: boolean
  readonly side: number
  readonly disk: number
  readonly video: number
  readonly orbit: number
  readonly cardW: number
  readonly cardH: number
}

function clampValue(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

function measureLayout(): GateLayout {
  const width = window.innerWidth
  const height = window.innerHeight
  const short = Math.min(width, height)
  const disk = Math.round(clampValue(short * 0.4, 140, 280))
  const cardW = Math.round(clampValue(disk * 0.39, 60, 108))
  const cardH = Math.round(cardW * 0.43)
  const smallest = disk / 2 + cardW * 0.55 + 10
  const largest = (short * 0.94 - cardH) / 2
  return {
    horizontal: width >= height,
    compact: short < 520,
    side: Math.max(width, height),
    disk,
    video: Math.round(disk * 0.78),
    orbit: Math.round(clampValue(disk * 0.84, smallest, Math.max(smallest, largest))),
    cardW,
    cardH,
  }
}

function useGateLayout(): GateLayout {
  const [layout, setLayout] = useState(measureLayout)
  useEffect(() => {
    const resize = () => setLayout(measureLayout())
    window.addEventListener('resize', resize, { passive: true })
    return () => window.removeEventListener('resize', resize)
  }, [])
  return layout
}

function Circuit({ side, radius, running, horizontal }: { side: number; radius: number; running: boolean; horizontal: boolean }) {
  const t = side / 2
  const base = [
    `M ${t} 0 L ${t} ${t - radius}`,
    `M ${t} ${t + radius} L ${t} ${side}`,
    `M ${t} ${t - radius} A ${radius} ${radius} 0 1 1 ${t} ${t + radius} A ${radius} ${radius} 0 1 1 ${t} ${t - radius}`,
  ].join(' ')
  const lights = [
    `M ${t} 0 L ${t} ${t - radius} A ${radius} ${radius} 0 0 1 ${t} ${t + radius} L ${t} ${side}`,
    `M ${t} 0 L ${t} ${t - radius} A ${radius} ${radius} 0 0 0 ${t} ${t + radius} L ${t} ${side}`,
  ]
  return (
    <svg
      aria-hidden="true"
      width={side}
      height={side}
      className={`pointer-events-none absolute top-0 left-0 origin-center -translate-x-1/2 -translate-y-1/2 ${horizontal ? 'rotate-0' : '-rotate-90'}`}
    >
      <path d={base} fill="none" stroke="currentColor" strokeWidth={1} className="text-black/10" />
      <g opacity={0.85}>
        {lights.map((path) => (
          <path
            key={path}
            d={path}
            pathLength={100}
            fill="none"
            stroke="#1AB24F"
            strokeWidth={2}
            strokeLinecap="round"
            className={`sirkuit-cahaya ${running ? 'sirkuit-cahaya-jalan' : ''}`}
          />
        ))}
      </g>
    </svg>
  )
}

function ProductOrbit({ leaving, layout }: { leaving: boolean; layout: GateLayout }) {
  const card: CSSProperties = {
    width: layout.cardW,
    height: layout.cardH,
    borderRadius: Math.round(layout.cardH * 0.3),
  }
  return (
    <div
      aria-hidden="true"
      style={{ '--r': `${layout.orbit}px` } as CSSProperties}
      className={`absolute top-0 left-0 transition-[opacity,scale] duration-700 ${OPEN_EASE} ${
        leaving ? 'scale-110 opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      <div className="absolute top-0 left-0 h-[calc(var(--r)*2)] w-[calc(var(--r)*2)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#195279]/15" />
      <div className="loading-orbit absolute top-0 left-0">
        {PRODUCTS.map((product, index) => {
          const angle = (index / PRODUCTS.length) * 360
          const arm: CSSProperties = { transform: `rotate(${angle}deg) translateY(calc(var(--r) * -1))` }
          const upright: CSSProperties = { transform: `rotate(${-angle}deg)` }
          const entrance: CSSProperties = { animationDelay: `${180 + index * 90}ms` }
          return (
            <div key={product.id} className="absolute top-0 left-0" style={arm}>
              <div className="absolute top-0 left-0" style={upright}>
                <div className="loading-orbit-counter absolute top-0 left-0">
                  <div
                    className="loading-orbit-card absolute top-0 left-0 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center border border-[#e3ecef] bg-white px-2 shadow-[0_12px_30px_-16px_rgba(25,82,121,0.35)]"
                    style={{ ...card, ...entrance }}
                  >
                    <img src={product.logo} alt="" draggable={false} className="max-h-[78%] w-auto max-w-full object-contain" />
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function LoadingScreen() {
  const phase = useExperience((state) => state.phase)
  const done = useLoading((state) => state.done)
  const error = useLoading((state) => state.error)
  const t = useT()
  const target = loadingProgress(done)
  const label = currentLoadingLabel(done)
  const layout = useGateLayout()
  const horizontal = layout.horizontal
  const [shown, setShown] = useState(0)
  const [grown, setGrown] = useState(false)
  const [videoReady, setVideoReady] = useState(false)
  const [present, setPresent] = useState(true)
  const [closing, setClosing] = useState<Closing>('idle')
  const shownRef = useRef(0)
  const opening = phase !== 'loading' && closing === 'idle'
  const away = opening || closing === 'armed'

  useEffect(() => {
    let frame = 0
    const step = () => {
      const next = shownRef.current + (target - shownRef.current) * 0.14
      shownRef.current = Math.abs(target - next) < 0.002 ? target : next
      setShown(shownRef.current)
      if (shownRef.current !== target) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target])

  useEffect(() => {
    const frame = requestAnimationFrame(() => setGrown(true))
    const fallback = window.setTimeout(() => setVideoReady(true), 600)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(fallback)
    }
  }, [])

  useEffect(() => {
    if (!opening) return
    const timer = window.setTimeout(() => setPresent(false), OPEN_MS + 120)
    return () => window.clearTimeout(timer)
  }, [opening])

  useEffect(() => {
    let busy = false
    const down = (event: KeyboardEvent) => {
      if (busy || !isReloadKey(event)) return
      event.preventDefault()
      busy = true
      if (useExperience.getState().phase === 'loading') {
        window.location.reload()
        return
      }
      setClosing('armed')
      requestAnimationFrame(() => requestAnimationFrame(() => setClosing('run')))
      window.setTimeout(() => window.location.reload(), CLOSE_MS + 80)
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])

  const percent = Math.round(shown * 100)

  if (!present && closing === 'idle') return null

  const motion = closing === 'run' ? `duration-[700ms] ${CLOSE_EASE}` : opening ? `duration-[1100ms] ${OPEN_EASE}` : 'duration-0'
  const leaf = `absolute bg-[#F9F9F9] transition-transform ${motion}`

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`The Seleris Experience · ${percent}%`}
      className={`fixed inset-0 z-50 overflow-hidden ${away ? 'pointer-events-none' : ''}`}
    >
      <div
        className={`${leaf} delay-[70ms] ${horizontal ? 'top-0 right-0 h-full w-1/2' : 'bottom-0 left-0 h-1/2 w-full'} ${
          away ? (horizontal ? 'translate-x-full' : 'translate-y-full') : ''
        }`}
      />
      <div
        className={`${leaf} top-0 left-0 z-20 ${horizontal ? 'h-full w-1/2' : 'h-1/2 w-full'} ${
          away ? (horizontal ? 'translate-x-[calc(-100%_-_11rem)]' : 'translate-y-[calc(-100%_-_11rem)]') : ''
        }`}
      >
        <div className={`absolute ${horizontal ? 'top-1/2 right-0' : 'bottom-0 left-1/2'}`}>
          <Circuit
            side={layout.side}
            radius={layout.disk / 2}
            running={grown && !away && closing === 'idle'}
            horizontal={horizontal}
          />
          <ProductOrbit leaving={away} layout={layout} />
          <div
            style={{ width: layout.disk, height: layout.disk }}
            className={`absolute top-0 left-0 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#F9F9F9] shadow-2xl transition-transform duration-700 ${OPEN_EASE} ${
              grown && !away ? 'scale-100' : 'scale-95'
            }`}
          >
            <video
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              aria-hidden="true"
              onLoadedData={() => setVideoReady(true)}
              onCanPlay={() => setVideoReady(true)}
              onContextMenu={(event) => event.preventDefault()}
              style={{ width: layout.video }}
              className={`h-auto object-contain transition-opacity duration-200 ease-out ${videoReady ? 'opacity-100' : 'opacity-0'}`}
            >
              <source src={loadingMov} type="video/quicktime" />
              <source src={loadingWebm} type="video/webm" />
            </video>
          </div>
        </div>
      </div>
      <div
        className={`absolute z-30 flex flex-col gap-1.5 transition-opacity duration-500 ${
          horizontal
            ? `items-start text-left ${layout.compact ? 'bottom-4 left-5' : 'bottom-10 left-10'}`
            : 'inset-x-0 bottom-6 items-center text-center'
        } ${opening || closing !== 'idle' ? 'opacity-0' : 'opacity-100'}`}
      >
        <p className="eyebrow">The Seleris Experience</p>
        <p className="text-[11.5px] text-muted">
          {error ? t('loadingFailed') : label ? `${t(label)} · ` : ''}
          {error ? null : <span className="tabular-nums">{percent}%</span>}
        </p>
      </div>
    </div>
  )
}
