import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState, type ReactNode } from 'react'
import { ASSISTANT_COPY, DEMO_URL } from '../content/assistant'
import { GALLERIES } from '../content/galleries'
import { COMPANY } from '../content/history'
import { PRODUCTS } from '../content/products'
import type { Lang } from '../content/types'
import { UI } from '../content/ui'
import { IS_HQ } from '../lib/variant'
import { summonAssistant, useAssistant } from '../state/assistant'
import { useExperience } from '../state/experience'
import { navigation } from '../state/navigation'
import { isSeat } from '../three/hq/stations'
import { ArrowRightIcon, CloseIcon, ExternalIcon } from './Icons'
import { useMediaQuery } from './useMediaQuery'

type View = 'menu' | 'galleries' | 'about' | 'products' | 'controls'

const SEATED_DELAY_MS = 30000

function Choice({ children, onClick, tone = 'plain' }: { children: ReactNode; onClick: () => void; tone?: 'plain' | 'muted' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-left text-[13px] font-medium transition-colors ${
        tone === 'muted' ? 'text-muted hover:bg-white/70 hover:text-ink' : 'bg-white/75 text-ink hover:bg-white'
      }`}
    >
      <span className="min-w-0 flex-1">{children}</span>
      {tone === 'plain' ? <ArrowRightIcon width={15} height={15} className="shrink-0 text-navy" /> : null}
    </button>
  )
}

function Avatar() {
  return (
    <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_50%_45%,#e9fdff_0%,#7fe9ff_38%,#1f8fb8_100%)] shadow-[0_0_24px_rgba(79,216,255,0.55)]">
      <span className="absolute inset-[-5px] rounded-full border border-cyan/40" />
    </span>
  )
}

function DialogBody({ language, seated }: { language: Lang; seated: boolean }) {
  const [view, setView] = useState<View>('menu')
  const touch = useMediaQuery('(pointer: coarse)')
  const close = () => navigation.closeOverlay()
  const back = <Choice tone="muted" onClick={() => setView('menu')}>{ASSISTANT_COPY.back[language]}</Choice>

  const message: Record<View, string> = {
    menu: (seated ? ASSISTANT_COPY.greetingSeated : ASSISTANT_COPY.greeting)[language],
    galleries: ASSISTANT_COPY.pickGallery[language],
    about: `${COMPANY.founding.value[language]} ${COMPANY.description.value[language]}`,
    products: ASSISTANT_COPY.productIntro[language],
    controls: (touch ? UI.touchHint : UI.freeHint)[language],
  }

  return (
    <>
      <div className="flex items-center gap-3 pr-10">
        <Avatar />
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-ink">{ASSISTANT_COPY.name[language]}</p>
          <p className="truncate text-[11.5px] text-muted">{ASSISTANT_COPY.role[language]}</p>
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4, transition: { duration: 0.15 } }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="mt-4 rounded-2xl rounded-tl-md bg-[#eaf7fb] px-4 py-3 text-[13px] leading-relaxed text-ink">{message[view]}</p>
          {view === 'products' ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {PRODUCTS.map((product) => (
                <span key={product.id} className="rounded-full border border-line bg-white/80 px-3 py-1 text-[12px] text-ink-soft">
                  {product.name}
                </span>
              ))}
            </div>
          ) : null}
          <div className="mt-4 grid gap-1.5">
            {view === 'menu' ? (
              <>
                <Choice onClick={() => setView('galleries')}>{ASSISTANT_COPY.galleries[language]}</Choice>
                <Choice onClick={() => setView('about')}>{ASSISTANT_COPY.about[language]}</Choice>
                <Choice onClick={() => setView('products')}>{ASSISTANT_COPY.products[language]}</Choice>
                <Choice
                  onClick={() => {
                    close()
                    navigation.chooseMode('guided')
                  }}
                >
                  {ASSISTANT_COPY.tour[language]}
                </Choice>
                <Choice onClick={() => setView('controls')}>{ASSISTANT_COPY.controls[language]}</Choice>
                <a
                  href={DEMO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-between gap-3 rounded-2xl bg-white/75 px-4 py-2.5 text-[13px] font-medium text-ink transition-colors hover:bg-white"
                >
                  {ASSISTANT_COPY.demo[language]}
                  <ExternalIcon width={14} height={14} className="shrink-0 text-navy" />
                </a>
                <Choice tone="muted" onClick={close}>
                  {ASSISTANT_COPY.dismiss[language]}
                </Choice>
              </>
            ) : null}
            {view === 'galleries' ? (
              <>
                {GALLERIES.map((gallery) => (
                  <Choice key={gallery.id} onClick={() => navigation.goToGallery(gallery.id)}>
                    <span className="mr-2 font-semibold text-navy tabular-nums">{gallery.number}</span>
                    {gallery.title[language]}
                  </Choice>
                ))}
                {back}
              </>
            ) : null}
            {view === 'about' ? (
              <>
                <Choice onClick={() => navigation.goToGallery('beginning')}>{ASSISTANT_COPY.seeBeginning[language]}</Choice>
                {back}
              </>
            ) : null}
            {view === 'products' ? (
              <>
                <Choice onClick={() => navigation.goToGallery('ecosystem')}>{ASSISTANT_COPY.seeProducts[language]}</Choice>
                {back}
              </>
            ) : null}
            {view === 'controls' ? back : null}
          </div>
        </motion.div>
      </AnimatePresence>
    </>
  )
}

export function AssistantDialog() {
  const overlay = useExperience((state) => state.overlay)
  const language = useExperience((state) => state.language)
  const phase = useExperience((state) => state.phase)
  const station = useExperience((state) => state.station)
  const destination = useExperience((state) => state.destination)
  const walking = useExperience((state) => state.walking)
  const seated = useAssistant((state) => state.target !== null)
  const open = overlay === 'assistant'

  useEffect(() => {
    if (!IS_HQ || phase !== 'atrium' || walking || destination !== null || overlay !== 'none' || !isSeat(station)) return
    if (useAssistant.getState().greeted) return
    const timer = window.setTimeout(summonAssistant, SEATED_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [destination, overlay, phase, station, walking])

  if (!IS_HQ) return null

  return (
    <AnimatePresence>
      {open ? (
        <motion.section
          key="assistant"
          role="dialog"
          aria-modal="false"
          aria-label={ASSISTANT_COPY.name[language]}
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98, transition: { duration: 0.2 } }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="glass-panel fixed inset-x-3 bottom-3 z-40 max-h-[78vh] overflow-y-auto overscroll-contain rounded-3xl p-5 sm:inset-x-auto sm:right-6 sm:bottom-auto sm:top-1/2 sm:w-[380px] sm:-translate-y-1/2 short:max-h-[calc(100dvh-1.5rem)]! short:p-4!"
        >
          <button
            type="button"
            onClick={() => navigation.closeOverlay()}
            aria-label={UI.close[language]}
            className="absolute top-4 right-4 grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-white hover:text-ink"
          >
            <CloseIcon />
          </button>
          <DialogBody language={language} seated={seated} />
        </motion.section>
      ) : null}
    </AnimatePresence>
  )
}
