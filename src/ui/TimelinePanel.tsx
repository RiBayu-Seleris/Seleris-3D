import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useRef } from 'react'
import { MILESTONES, type Milestone } from '../content/milestones'
import { UI } from '../content/ui'
import { useExperience } from '../state/experience'
import { navigation } from '../state/navigation'
import { CloseIcon, ExternalIcon } from './Icons'
import { StatusBadge } from './StatusBadge'
import { useT } from './useT'

interface YearGroup {
  readonly key: string
  readonly label: string
  readonly items: readonly Milestone[]
}

export function TimelinePanel() {
  const overlay = useExperience((state) => state.overlay)
  const language = useExperience((state) => state.language)
  const closeButton = useRef<HTMLButtonElement>(null)
  const t = useT()
  const open = overlay === 'timeline'

  const groups = useMemo<YearGroup[]>(() => {
    const dated = new Map<number, Milestone[]>()
    const undated: Milestone[] = []
    for (const milestone of MILESTONES) {
      if (milestone.year === null) undated.push(milestone)
      else dated.set(milestone.year, [...(dated.get(milestone.year) ?? []), milestone])
    }
    const result: YearGroup[] = [...dated.entries()]
      .sort(([a], [b]) => a - b)
      .map(([year, items]) => ({ key: String(year), label: String(year), items }))
    if (undated.length) result.push({ key: 'undated', label: UI.undated[language], items: undated })
    return result
  }, [language])

  useEffect(() => {
    if (open) closeButton.current?.focus()
  }, [open])

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="timeline"
          className="fixed inset-0 z-40 grid place-items-center bg-[#0f2233]/20 p-3 backdrop-blur-[3px] sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => navigation.closeOverlay()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="timeline-title"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
            className="glass-panel relative flex max-h-[90vh] w-full max-w-[820px] flex-col overflow-hidden rounded-[28px]"
          >
            <div className="border-b border-line/70 px-5 pt-6 pb-5 sm:px-8">
              <button
                ref={closeButton}
                type="button"
                onClick={() => navigation.closeOverlay()}
                aria-label={t('close')}
                className="absolute top-4 right-4 grid h-10 w-10 place-items-center rounded-full text-muted transition-colors hover:bg-white hover:text-ink"
              >
                <CloseIcon />
              </button>
              <p className="eyebrow">The Seleris Experience</p>
              <h2 id="timeline-title" className="mt-3 text-[21px] font-semibold text-ink">
                {t('journeyTimeline')}
              </h2>
              <p className="mt-2 max-w-[36rem] text-[13px] leading-relaxed text-muted">{t('timelineIntro')}</p>
            </div>
            <div className="overflow-y-auto px-5 pb-8 sm:px-8">
              {groups.map((group) => (
                <section key={group.key} className="relative grid gap-3 pt-6 sm:grid-cols-[96px_1fr] sm:gap-6">
                  <h3 className="text-[22px] font-light text-navy tabular-nums sm:sticky sm:top-6 sm:self-start">{group.label}</h3>
                  <ul className="grid gap-3 border-l border-line pl-5">
                    {group.items.map((milestone) => (
                      <li key={milestone.id} className="relative">
                        <span className="absolute top-2 -left-[25px] h-2 w-2 rounded-full border border-white bg-cyan" />
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={milestone.status} />
                          {milestone.period ? (
                            <span className="text-[11px] font-medium tracking-[0.12em] text-muted">{milestone.period}</span>
                          ) : null}
                        </div>
                        <p className="mt-1.5 text-[14px] font-medium text-ink">{milestone.title[language]}</p>
                        <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{milestone.description[language]}</p>
                        {milestone.reference ? (
                          <p className="mt-1 text-[11.5px] text-muted">
                            {t('reference')}: <span className="font-medium text-ink-soft">{milestone.reference}</span>
                          </p>
                        ) : null}
                        {milestone.dateNote ? (
                          <p className="mt-0.5 text-[11.5px] text-[#8a5a12]">{milestone.dateNote[language]}</p>
                        ) : null}
                        {milestone.source?.url ? (
                          <a
                            href={milestone.source.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-[11.5px] text-navy underline-offset-4 hover:underline"
                          >
                            {t('source')}: {milestone.source.label}
                            <ExternalIcon width={12} height={12} />
                          </a>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
