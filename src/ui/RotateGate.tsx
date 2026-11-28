import { AnimatePresence, motion } from 'framer-motion'
import { canRequestLandscape, PORTRAIT_BLOCK_QUERY, requestLandscape } from '../lib/orientation'
import { useExperience } from '../state/experience'
import { useMediaQuery } from './useMediaQuery'

const COPY = {
  title: { id: 'Putar HP Anda', en: 'Rotate your device' },
  body: {
    id: 'The Seleris Experience dijelajahi dalam posisi mendatar (landscape), seperti bermain game. Putar HP Anda untuk melanjutkan.',
    en: 'The Seleris Experience is explored in landscape, just like a game. Rotate your device to continue.',
  },
  action: { id: 'Layar penuh & putar otomatis', en: 'Fullscreen & auto-rotate' },
} as const

export function RotateGate() {
  const blocked = useMediaQuery(PORTRAIT_BLOCK_QUERY)
  const language = useExperience((state) => state.language)
  return (
    <AnimatePresence>
      {blocked ? (
        <motion.div
          key="rotate"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="rotate-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          className="fixed inset-0 z-[80] grid place-items-center bg-[#F9F9F9] px-8 text-center"
        >
          <div className="flex max-w-[320px] flex-col items-center">
            <div className="rotate-hint relative h-[92px] w-[56px] rounded-[14px] border-[3px] border-navy">
              <span className="absolute top-2 left-1/2 h-[3px] w-4 -translate-x-1/2 rounded-full bg-navy/40" />
              <span className="absolute inset-x-2 top-5 bottom-5 rounded-[4px] bg-[radial-gradient(circle_at_50%_40%,#7fe9ff,#1f8fb8)] opacity-80" />
            </div>
            <h2 id="rotate-title" className="mt-9 text-[20px] font-semibold text-ink">
              {COPY.title[language]}
            </h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{COPY.body[language]}</p>
            {canRequestLandscape() ? (
              <button
                type="button"
                onClick={() => void requestLandscape()}
                className="mt-7 h-11 rounded-full bg-navy px-6 text-[13px] font-medium text-white hover:bg-navy-deep"
              >
                {COPY.action[language]}
              </button>
            ) : null}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
