import type { DayPhase } from '../lib/daylight'
import { usePeerDirectory } from '../net/peers'
import { useRealtime } from '../net/realtimeStatus'
import { useExperience } from '../state/experience'
import { useSceneClock } from '../state/sceneClock'
import { useT } from './useT'

const DOT: Record<string, string> = { online: 'bg-emerald-500', connecting: 'bg-amber-400', retrying: 'bg-amber-400' }

const PHASE_LABEL = {
  day: 'phaseDay',
  sunrise: 'phaseSunrise',
  sunset: 'phaseSunset',
  twilight: 'phaseTwilight',
  night: 'phaseNight',
} as const satisfies Record<DayPhase, string>

const CHIP = 'glass-panel flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-medium text-ink-soft'

function pad(value: number): string {
  return value.toString().padStart(2, '0')
}

export function PresenceBadge() {
  const status = useRealtime((state) => state.status)
  const others = usePeerDirectory((state) => state.ids.length)
  const phase = useExperience((state) => state.phase)
  const nearby = useExperience((state) => state.nearby)
  const hours = useSceneClock((state) => state.hours)
  const minutes = useSceneClock((state) => state.minutes)
  const dayPhase = useSceneClock((state) => state.phase)
  const t = useT()
  if (phase !== 'atrium') return null
  return (
    <div
      className={`pointer-events-none fixed top-[4.4rem] right-4 z-20 flex-col items-end gap-1.5 sm:top-[4.8rem] sm:right-6 sm:flex lg:right-8 ${nearby ? 'hidden' : 'flex'}`}
    >
      <p className={CHIP} aria-live="off">
        <span className="tabular-nums">
          {pad(hours)}.{pad(minutes)} WIB
        </span>
        <span className="text-line">·</span>
        {t(PHASE_LABEL[dayPhase])}
      </p>
      {status !== 'off' ? (
        <p role="status" className={CHIP}>
          <span className={`h-2 w-2 rounded-full ${DOT[status] ?? 'bg-line'}`} />
          {status === 'online' ? `${t('presenceOnline')} · ${others} ${t('presenceOthers')}` : t('presenceConnecting')}
        </p>
      ) : null}
    </div>
  )
}
