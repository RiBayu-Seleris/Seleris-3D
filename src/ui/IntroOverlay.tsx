import { AnimatePresence, motion, type Variants } from 'framer-motion'
import { requestLandscape } from '../lib/orientation'
import { MAIN_SITE_URL } from '../content/ui'
import { useExperience } from '../state/experience'
import { navigation } from '../state/navigation'
import { ArrowRightIcon, ExternalIcon } from './Icons'
import { useT } from './useT'

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.14, delayChildren: 0.5 } },
}

const item: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } },
}

export function IntroOverlay() {
  const phase = useExperience((state) => state.phase)
  const reducedMotion = useExperience((state) => state.reducedMotion)
  const t = useT()
  const visible = phase === 'intro' || phase === 'outside'
  const outside = phase === 'outside'
  const itemVariants: Variants = reducedMotion
    ? { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.2 } } }
    : item
  return (
    <AnimatePresence>
      {visible ? (
        <motion.section
          key={phase}
          className="pointer-events-none fixed inset-0 z-20"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.6 } }}
          aria-labelledby="intro-title"
        >
          <div className="absolute inset-0 bg-linear-to-t from-mist/95 via-mist/45 to-transparent md:bg-linear-to-r md:from-mist/92 md:via-mist/50 md:via-45% md:to-transparent md:to-75%" />
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="pointer-events-auto absolute inset-x-0 bottom-0 max-w-[600px] px-6 pb-10 sm:px-10 sm:pb-14 md:top-1/2 md:bottom-auto md:-translate-y-1/2 md:px-14 md:pb-0 lg:px-20"
          >
            <motion.p variants={itemVariants} className="eyebrow">
              PT Seleris Meditekno Internasional
            </motion.p>
            <motion.h1
              id="intro-title"
              variants={itemVariants}
              className="mt-4 text-[clamp(1.7rem,3vw,2.75rem)] leading-[1.08] font-semibold tracking-[0.04em] text-ink uppercase"
            >
              The Seleris Experience
            </motion.h1>
            <motion.p variants={itemVariants} className="mt-4 text-[clamp(0.98rem,1.25vw,1.12rem)] font-light text-ink-soft">
              {outside ? t('outsideTitle') : t('tagline')}
            </motion.p>
            <motion.p variants={itemVariants} className="mt-3 max-w-[30rem] text-[14px] leading-relaxed text-muted">
              {outside ? t('outsideBody') : t('introBody')}
            </motion.p>
            <motion.div variants={itemVariants} className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  void requestLandscape()
                  void navigation.enter()
                }}
                className="group flex h-12 items-center gap-3 rounded-full bg-navy pr-5 pl-6 text-[13.5px] font-medium tracking-wide text-white shadow-[0_14px_30px_-14px_rgba(25,82,121,0.8)] transition-colors hover:bg-navy-deep"
              >
                {outside ? t('enterAgain') : t('enter')}
                <ArrowRightIcon className="transition-transform group-hover:translate-x-0.5" />
              </button>
              {outside ? (
                <a
                  href={MAIN_SITE_URL}
                  className="glass-panel flex h-12 items-center gap-2 rounded-full px-5 text-[13px] font-medium text-ink"
                >
                  {t('exploreSeleris')}
                  <ExternalIcon width={15} height={15} />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    void requestLandscape()
                    void navigation.skipIntro()
                  }}
                  className="h-12 rounded-full px-4 text-[13px] font-medium text-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
                >
                  {t('skipIntro')}
                </button>
              )}
            </motion.div>
            {outside ? (
              <motion.a
                variants={itemVariants}
                href={MAIN_SITE_URL}
                className="mt-4 inline-block text-[12.5px] text-muted underline-offset-4 hover:text-ink hover:underline"
              >
                {t('returnToMain')}
              </motion.a>
            ) : null}
          </motion.div>
        </motion.section>
      ) : null}
    </AnimatePresence>
  )
}
