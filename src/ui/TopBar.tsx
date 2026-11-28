import { AnimatePresence, motion } from 'framer-motion'
import logoDark from '../assets/brand/seleris-logo-dark.svg'
import { MAIN_SITE_URL } from '../content/ui'
import { useExperience } from '../state/experience'
import { navigation } from '../state/navigation'
import { ExitIcon, ExternalIcon } from './Icons'
import { LanguageToggle } from './LanguageToggle'
import { useT } from './useT'

export function TopBar() {
  const phase = useExperience((state) => state.phase)
  const mode = useExperience((state) => state.mode)
  const setMode = useExperience((state) => state.setMode)
  const t = useT()
  if (phase === 'loading') return null
  const inside = phase === 'atrium' || phase === 'entering' || phase === 'leaving'
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5 lg:px-8">
      <a
        href={MAIN_SITE_URL}
        className="glass-panel pointer-events-auto flex h-11 items-center gap-3 rounded-full pr-5 pl-4"
        aria-label="Seleris"
      >
        <img src={logoDark} alt="Seleris" className="h-[18px] w-auto" />
        <span className="hidden h-4 w-px bg-line md:block" />
        <span className="hidden text-[10px] font-medium tracking-[0.3em] text-muted uppercase md:block">
          The Seleris Experience
        </span>
      </a>
      <AnimatePresence>
        {phase === 'atrium' ? (
          <motion.div
            key="mode"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="glass-panel pointer-events-auto absolute top-4 left-1/2 hidden -translate-x-1/2 rounded-full p-1 sm:top-5 lg:flex"
            role="group"
            aria-label={`${t('guidedJourney')} / ${t('freeExploration')}`}
          >
            {(['guided', 'free'] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                onClick={() => setMode(value)}
                className={`h-8 rounded-full px-4 text-[12px] font-medium transition-colors ${
                  mode === value ? 'bg-ink text-white' : 'text-muted hover:text-ink'
                }`}
              >
                {value === 'guided' ? t('guidedJourney') : t('freeExploration')}
              </button>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
      <div className="pointer-events-auto flex items-center gap-2">
        <LanguageToggle />
        {inside ? (
          <button
            type="button"
            onClick={() => void navigation.exit()}
            disabled={phase !== 'atrium'}
            className="glass-panel flex h-11 items-center gap-2 rounded-full px-4 text-[12.5px] font-medium text-ink transition-opacity disabled:opacity-50"
            aria-label={t('exitExperience')}
          >
            <ExitIcon />
            <span className="hidden sm:inline">{t('exit')}</span>
          </button>
        ) : (
          <a
            href={MAIN_SITE_URL}
            className="glass-panel flex h-11 items-center gap-2 rounded-full px-4 text-[12.5px] font-medium text-ink"
          >
            <span className="hidden sm:inline">{t('backToMain')}</span>
            <span className="sm:hidden">seleris.ai</span>
            <ExternalIcon width={15} height={15} />
          </a>
        )}
      </div>
    </header>
  )
}
