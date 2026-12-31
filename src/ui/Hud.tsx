import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { GALLERIES } from '../content/galleries'
import { useExperience } from '../state/experience'
import { navigation } from '../state/navigation'
import { ArrowLeftIcon, ArrowRightIcon, AtriumIcon, EyeIcon, MapIcon, PersonIcon, SkipIcon, TimelineIcon } from './Icons'
import { stationTitle } from './stationInfo'
import { useT } from './useT'

function BarButton({
  label,
  onClick,
  children,
  showLabel = false,
  compactHidden = false,
}: {
  label: string
  onClick: () => void
  children: ReactNode
  showLabel?: boolean
  compactHidden?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`${compactHidden ? 'hidden sm:flex' : 'flex'} h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-[12.5px] font-medium text-ink-soft transition-colors hover:bg-white hover:text-ink`}
    >
      {children}
      {showLabel ? <span className="hidden xl:inline">{label}</span> : null}
    </button>
  )
}

export function Hud() {
  const phase = useExperience((state) => state.phase)
  const station = useExperience((state) => state.station)
  const destination = useExperience((state) => state.destination)
  const visited = useExperience((state) => state.visited)
  const language = useExperience((state) => state.language)
  const walking = useExperience((state) => state.walking)
  const liftRiding = useExperience((state) => state.liftRiding)
  const viewMode = useExperience((state) => state.viewMode)
  const toggleViewMode = useExperience((state) => state.toggleViewMode)
  const t = useT()
  const traveling = phase === 'entering' || phase === 'leaving' || (phase === 'atrium' && destination !== null)
  const shownStation = destination ?? station
  const progress = visited.length / GALLERIES.length

  return (
    <>
      <AnimatePresence>
        {phase === 'atrium' ? (
          <motion.nav
            key="bar"
            aria-label={t('museumMap')}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="glass-panel fixed bottom-4 left-1/2 z-30 flex w-[calc(100%-2rem)] max-w-[760px] -translate-x-1/2 items-center gap-1 rounded-full p-1.5 sm:bottom-6"
          >
            <BarButton label={t('back')} onClick={() => navigation.previous()}>
              <ArrowLeftIcon />
            </BarButton>
            <div className="min-w-0 flex-1 px-2 sm:px-3">
              <p className="truncate text-[10px] font-medium tracking-[0.24em] text-muted uppercase">
                {visited.length}/{GALLERIES.length} {t('galleriesVisited')}
              </p>
              <p className={`truncate text-[13px] font-medium text-ink transition-opacity ${destination ? 'opacity-60' : ''}`}>
                {walking ? t('walkingLabel') : stationTitle(shownStation, language)}
              </p>
              <div className="mt-1 h-[2px] w-full overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-linear-to-r from-navy to-cyan transition-[width] duration-700"
                  style={{ width: `${progress * 100}%` }}
                />
              </div>
            </div>
            {walking ? (
              <BarButton label={viewMode === 'third' ? t('viewFirst') : t('viewThird')} onClick={toggleViewMode}>
                {viewMode === 'third' ? <EyeIcon /> : <PersonIcon />}
              </BarButton>
            ) : null}
            <BarButton label={t('timeline')} onClick={() => navigation.openOverlay('timeline')} showLabel compactHidden>
              <TimelineIcon />
            </BarButton>
            <BarButton label={t('map')} onClick={() => navigation.openOverlay('map')} showLabel>
              <MapIcon />
            </BarButton>
            <BarButton label={t('returnToAtrium')} onClick={() => navigation.returnToAtrium()}>
              <AtriumIcon />
            </BarButton>
            <button
              type="button"
              onClick={() => navigation.next()}
              className="flex h-11 items-center gap-2 rounded-full bg-navy pr-4 pl-4 text-[12.5px] font-medium text-white transition-colors hover:bg-navy-deep sm:pl-5"
              aria-label={t('continue')}
            >
              <span className="hidden sm:inline">{t('continue')}</span>
              <ArrowRightIcon />
            </button>
          </motion.nav>
        ) : null}
      </AnimatePresence>
      <AnimatePresence>
        {traveling && !liftRiding ? (
          <motion.button
            key="skip"
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            onClick={() => void navigation.skipTransition()}
            className="glass-panel fixed right-4 bottom-[5.4rem] z-30 flex h-10 items-center gap-2 rounded-full px-4 text-[12px] font-medium text-ink sm:right-6 sm:bottom-24"
          >
            {t('skipTransition')}
            <SkipIcon width={15} height={15} />
          </motion.button>
        ) : null}
      </AnimatePresence>
    </>
  )
}
