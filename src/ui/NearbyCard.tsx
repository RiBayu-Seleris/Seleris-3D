import { AnimatePresence, motion } from 'framer-motion'
import { useExperience } from '../state/experience'
import { ArrowRightIcon } from './Icons'
import { nearbyInfo } from './nearbyInfo'

export function NearbyCard() {
  const nearby = useExperience((state) => state.nearby)
  const walking = useExperience((state) => state.walking)
  const overlay = useExperience((state) => state.overlay)
  const language = useExperience((state) => state.language)
  const info = walking && overlay === 'none' && nearby ? nearbyInfo(nearby, language) : null
  return (
    <AnimatePresence>
      {info ? (
        <motion.div
          key={nearby}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 6, transition: { duration: 0.18 } }}
          className="glass-panel fixed inset-x-4 top-[4.6rem] z-20 flex items-center gap-4 rounded-3xl p-4 sm:inset-x-auto sm:top-auto sm:bottom-[6.4rem] sm:left-1/2 sm:w-[420px] sm:-translate-x-1/2"
          aria-live="polite"
        >
          <div className="min-w-0 flex-1">
            <p className="eyebrow">{info.eyebrow}</p>
            <p className="mt-1.5 truncate text-[15px] font-semibold text-ink">{info.title}</p>
            {info.body ? <p className="truncate text-[12px] text-muted">{info.body}</p> : null}
          </div>
          {info.choices ? (
            <div className="flex shrink-0 gap-1.5" role="group" aria-label={info.title}>
              {info.choices.map((choice) => (
                <button
                  key={choice.label}
                  type="button"
                  onClick={choice.action}
                  aria-current={choice.current ? 'true' : undefined}
                  className={`grid h-11 w-11 place-items-center rounded-full text-[14px] font-semibold transition-colors ${
                    choice.current ? 'border border-navy/30 bg-white text-navy' : 'bg-navy text-white hover:bg-navy-deep'
                  }`}
                >
                  {choice.label}
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={info.action}
              className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-navy px-4 text-[12.5px] font-medium text-white hover:bg-navy-deep"
            >
              {info.actionLabel}
              <ArrowRightIcon width={16} height={16} />
            </button>
          )}
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
