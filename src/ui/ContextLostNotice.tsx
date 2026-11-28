import { useExperience } from '../state/experience'
import { useT } from './useT'

export function ContextLostNotice() {
  const lost = useExperience((state) => state.contextLost)
  const t = useT()
  if (!lost) return null
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-mist/80 p-6 backdrop-blur-sm" role="alertdialog" aria-live="assertive">
      <div className="glass-panel max-w-sm rounded-3xl p-6 text-center">
        <p className="text-[14px] leading-relaxed text-ink">{t('contextLost')}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 h-11 rounded-full bg-navy px-6 text-[13px] font-medium text-white hover:bg-navy-deep"
        >
          {t('reload')}
        </button>
      </div>
    </div>
  )
}
