import { AnimatePresence, motion } from 'framer-motion'
import { MAIN_SITE_URL } from '../content/ui'
import { useExperience } from '../state/experience'
import { navigation } from '../state/navigation'
import { ExternalIcon } from './Icons'
import { useT } from './useT'

export function FinaleOverlay() {
  const phase = useExperience((state) => state.phase)
  const station = useExperience((state) => state.station)
  const destination = useExperience((state) => state.destination)
  const overlay = useExperience((state) => state.overlay)
  const walking = useExperience((state) => state.walking)
  const language = useExperience((state) => state.language)
  const t = useT()
  const visible = phase === 'atrium' && station === 'future-finale' && destination === null && overlay === 'none' && !walking
  return (
    <AnimatePresence>
      {visible ? (
        <motion.section
          key="finale"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
          className="pointer-events-none fixed inset-0 z-20 flex items-end justify-center bg-linear-to-t from-mist/90 via-mist/30 to-transparent px-6 pb-28 sm:pb-32"
          aria-labelledby="finale-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto max-w-xl text-center"
          >
            <p className="eyebrow">{language === 'id' ? 'Akhir perjalanan' : 'End of the journey'}</p>
            <h2 id="finale-title" className="mt-4 text-[clamp(1.6rem,3vw,2.5rem)] font-semibold tracking-[0.05em] text-ink uppercase">
              The Seleris Experience
            </h2>
            <p className="mt-3 text-[15px] font-light text-ink-soft">{t('tagline')}</p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <a
                href="https://seleris.ai/about/company"
                className="flex h-12 items-center gap-2 rounded-full bg-navy px-6 text-[13px] font-medium text-white hover:bg-navy-deep"
              >
                {t('exploreSeleris')}
                <ExternalIcon width={15} height={15} />
              </a>
              <a
                href={MAIN_SITE_URL}
                className="glass-panel flex h-12 items-center gap-2 rounded-full px-6 text-[13px] font-medium text-ink"
              >
                {t('returnToMain')}
              </a>
            </div>
            <button
              type="button"
              onClick={() => navigation.returnToAtrium()}
              className="mt-4 text-[12.5px] text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              {t('returnToAtrium')}
            </button>
          </motion.div>
        </motion.section>
      ) : null}
    </AnimatePresence>
  )
}
