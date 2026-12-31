import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { useExperience } from '../state/experience'
import { useMediaQuery } from './useMediaQuery'
import { useT } from './useT'

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-grid h-6 min-w-6 place-items-center rounded-md border border-line bg-white px-1.5 font-sans text-[10.5px] font-semibold text-ink-soft shadow-[0_1px_0_rgba(16,42,64,0.12)]">
      {children}
    </kbd>
  )
}

export function ControlsHint() {
  const phase = useExperience((state) => state.phase)
  const overlay = useExperience((state) => state.overlay)
  const welcomeOpen = useExperience((state) => state.welcomeOpen)
  const walking = useExperience((state) => state.walking)
  const destination = useExperience((state) => state.destination)
  const mode = useExperience((state) => state.mode)
  const station = useExperience((state) => state.station)
  const coarse = useMediaQuery('(pointer: coarse)')
  const t = useT()
  const visible =
    phase === 'atrium' &&
    mode === 'free' &&
    station !== 'future-finale' &&
    overlay === 'none' &&
    !welcomeOpen &&
    !walking &&
    destination === null
  return (
    <AnimatePresence>
      {visible ? (
        coarse ? (
          <motion.p
            key="touch-hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="glass-panel pointer-events-none fixed bottom-[7.6rem] left-[8.6rem] z-20 max-w-[12.5rem] rounded-2xl px-3.5 py-2.5 text-[11.5px] leading-snug text-ink-soft sm:bottom-[8.4rem]"
          >
            {t('touchHint')}
          </motion.p>
        ) : (
          <motion.div
            key="key-hint"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="glass-panel pointer-events-none fixed bottom-[6.4rem] left-1/2 z-20 hidden -translate-x-1/2 items-center gap-4 rounded-full px-5 py-2.5 text-[11.5px] whitespace-nowrap text-muted md:flex"
          >
            <span className="flex items-center gap-1.5">
              <Key>W</Key>
              <Key>S</Key>
              <span className="ml-1">{t('walkKeys')}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Key>A</Key>
              <Key>D</Key>
              <span className="ml-1">{t('strafeKeys')}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Key>←</Key>
              <Key>↑</Key>
              <Key>↓</Key>
              <Key>→</Key>
              <span className="mx-0.5 text-line">/</span>
              <Key>{t('swipeKey')}</Key>
              <span className="ml-1">{t('turnKeys')}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Key>Shift</Key>
              <span className="ml-1">{t('runKey')}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Key>V</Key>
              <span className="ml-1">{t('viewKey')}</span>
            </span>
          </motion.div>
        )
      ) : null}
    </AnimatePresence>
  )
}
