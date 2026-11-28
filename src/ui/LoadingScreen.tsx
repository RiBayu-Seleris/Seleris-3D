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

function measureCircuit(): { side: number; radius: number } {
  return {
    side: Math.max(window.innerWidth, window.innerHeight),
    radius: window.innerWidth >= 1024 ? 140 : window.innerWidth >= 768 ? 120 : 85,
  }
}

function useCircuit(): { side: number; radius: number } {
  const [circuit, setCircuit] = useState(measureCircuit)
  useEffect(() => {
    const resize = () => setCircuit(measureCircuit())
    window.addEventListener('resize', resize, { passive: true })
    return () => window.removeEventListener('resize', resize)
  }, [])
  return circuit
}

function Circuit({ side, radius, running }: { side: number; radius: number; running: boolean }) {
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
      className="pointer-events-none absolute top-0 left-0 origin-center -translate-x-1/2 -translate-y-1/2 -rotate-90 lg:rotate-0"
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

function ProductOrbit({ leaving }: { leaving: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`absolute top-0 left-0 transition-[opacity,scale] duration-700 ${OPEN_EASE} [--r:138px] md:[--r:198px] lg:[--r:236px] ${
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
                    className="loading-orbit-card absolute top-0 left-0 flex h-[32px] w-[74px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[10px] border border-[#e3ecef] bg-white px-2 shadow-[0_12px_30px_-16px_rgba(25,82,121,0.35)] md:h-[40px] md:w-[94px] md:rounded-[12px] lg:h-[46px] lg:w-[108px] lg:rounded-[14px]"
                    style={entrance}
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
  const circuit = useCircuit()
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
        className={`${leaf} bottom-0 left-0 h-1/2 w-full delay-[70ms] lg:top-0 lg:right-0 lg:bottom-auto lg:left-auto lg:h-full lg:w-1/2 ${
          away ? 'translate-y-full lg:translate-x-full lg:translate-y-0' : ''
        }`}
      />
      <div
        className={`${leaf} top-0 left-0 z-20 h-1/2 w-full lg:h-full lg:w-1/2 ${
          away ? 'translate-y-[calc(-100%_-_11rem)] lg:translate-x-[calc(-100%_-_11rem)] lg:translate-y-0' : ''
        }`}
      >
        <div className="absolute bottom-0 left-1/2 lg:top-1/2 lg:right-0 lg:bottom-auto lg:left-auto">
          <Circuit side={circuit.side} radius={circuit.radius} running={grown && !away && closing === 'idle'} />
          <ProductOrbit leaving={away} />
          <div
            className={`absolute top-0 left-0 flex h-[170px] w-[170px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#F9F9F9] shadow-2xl transition-transform duration-700 ${OPEN_EASE} md:h-[240px] md:w-[240px] lg:h-[280px] lg:w-[280px] ${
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
              className={`h-auto w-[132px] object-contain transition-opacity duration-200 ease-out md:w-[186px] lg:w-[218px] ${
                videoReady ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <source src={loadingMov} type="video/quicktime" />
              <source src={loadingWebm} type="video/webm" />
            </video>
          </div>
        </div>
      </div>
      <div
        className={`absolute inset-x-0 bottom-6 z-30 flex flex-col items-center gap-1.5 text-center transition-opacity duration-500 lg:right-auto lg:bottom-10 lg:left-10 lg:items-start lg:text-left ${
          opening || closing !== 'idle' ? 'opacity-0' : 'opacity-100'
        }`}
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
