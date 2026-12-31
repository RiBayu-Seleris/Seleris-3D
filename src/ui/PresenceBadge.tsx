import { useExperience } from '../state/experience'
import { usePeerDirectory } from '../net/peers'
import { useRealtime } from '../net/realtimeStatus'
import { useT } from './useT'

const DOT: Record<string, string> = { online: 'bg-emerald-500', connecting: 'bg-amber-400', retrying: 'bg-amber-400' }

export function PresenceBadge() {
  const status = useRealtime((state) => state.status)
  const others = usePeerDirectory((state) => state.ids.length)
  const phase = useExperience((state) => state.phase)
  const t = useT()
  if (status === 'off' || phase !== 'atrium') return null
  const label = status === 'online' ? `${t('presenceOnline')} · ${others} ${t('presenceOthers')}` : t('presenceConnecting')
  return (
    <p
      role="status"
      className="glass-panel pointer-events-none fixed top-[4.4rem] right-4 z-20 flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-medium text-ink-soft sm:top-[4.8rem] sm:right-6 lg:right-8"
    >
      <span className={`h-2 w-2 rounded-full ${DOT[status] ?? 'bg-line'}`} />
      {label}
    </p>
  )
}
