import logoDark from '../assets/brand/seleris-logo-dark.svg'
import { GALLERIES } from '../content/galleries'
import { COMPANY, FOUNDER } from '../content/history'
import { MILESTONES } from '../content/milestones'
import { PRODUCTS } from '../content/products'
import { MAIN_SITE_URL } from '../content/ui'
import { useExperience } from '../state/experience'
import { ExternalIcon } from './Icons'
import { LanguageToggle } from './LanguageToggle'
import { StatusBadge } from './StatusBadge'
import { useT } from './useT'

export function FallbackExperience({ reason }: { reason: 'unsupported' | 'error' }) {
  const language = useExperience((state) => state.language)
  const t = useT()
  const dated = MILESTONES.filter((milestone) => milestone.year !== null).sort((a, b) => (a.year ?? 0) - (b.year ?? 0))
  return (
    <div className="h-full overflow-y-auto bg-mist">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <a href={MAIN_SITE_URL} aria-label="Seleris">
          <img src={logoDark} alt="Seleris" className="h-6 w-auto" />
        </a>
        <LanguageToggle />
      </header>
      <main className="mx-auto max-w-5xl px-5 pb-20 sm:px-8">
        <section className="pt-10 pb-12 sm:pt-16">
          <p className="eyebrow">{reason === 'error' ? t('loadingFailed') : t('fallbackTitle')}</p>
          <h1 className="mt-4 text-[clamp(1.7rem,4vw,2.6rem)] leading-tight font-semibold tracking-[0.04em] text-ink uppercase">
            The Seleris Experience
          </h1>
          <p className="mt-3 text-[16px] font-light text-ink-soft">{t('tagline')}</p>
          <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-muted">{t('fallbackBody')}</p>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label={t('museumMap')}>
          {GALLERIES.map((gallery) => (
            <article key={gallery.id} className="glass-panel rounded-3xl p-5">
              <p className="text-[12px] font-semibold text-navy tabular-nums">{gallery.number}</p>
              <h2 className="mt-1 text-[16px] font-semibold text-ink">{gallery.title[language]}</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{gallery.summary[language]}</p>
            </article>
          ))}
        </section>

        <section className="mt-12 grid gap-6 md:grid-cols-2">
          <article className="glass-panel rounded-3xl p-6">
            <p className="eyebrow">{t('founded')} {COMPANY.foundedYear.value}</p>
            <h2 className="mt-3 text-[17px] font-semibold text-ink">{COMPANY.legalName}</h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{COMPANY.founding.value[language]}</p>
            <h3 className="mt-5 text-[13px] font-semibold text-ink">{t('vision')}</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">{COMPANY.vision.value[language]}</p>
            <h3 className="mt-4 text-[13px] font-semibold text-ink">{t('mission')}</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">{COMPANY.mission.value[language]}</p>
          </article>
          <article className="glass-panel rounded-3xl p-6">
            <p className="eyebrow">Founder</p>
            <h2 className="mt-3 text-[17px] font-semibold text-ink">{FOUNDER.name}</h2>
            <p className="text-[12.5px] text-muted">{FOUNDER.role}</p>
            {FOUNDER.bio.map((paragraph) => (
              <p key={paragraph.en.slice(0, 24)} className="mt-3 text-[13px] leading-relaxed text-muted">
                {paragraph[language]}
              </p>
            ))}
          </article>
        </section>

        <section className="mt-12">
          <h2 className="text-[19px] font-semibold text-ink">{t('journeyTimeline')}</h2>
          <ul className="mt-5 grid gap-3">
            {dated.map((milestone) => (
              <li key={milestone.id} className="glass-panel flex flex-wrap items-start gap-x-5 gap-y-2 rounded-2xl p-4">
                <span className="w-14 text-[18px] font-light text-navy tabular-nums">{milestone.year}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium text-ink">{milestone.title[language]}</p>
                  <p className="text-[12.5px] text-muted">{milestone.description[language]}</p>
                </div>
                <StatusBadge status={milestone.status} />
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="text-[19px] font-semibold text-ink">Ecosystem</h2>
          <ul className="mt-5 flex flex-wrap gap-2">
            {PRODUCTS.map((product) => (
              <li key={product.id}>
                <a
                  href={product.url}
                  target="_blank"
                  rel="noreferrer"
                  className="glass-panel flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-medium text-ink"
                >
                  {product.name}
                  <ExternalIcon width={13} height={13} />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <a
          href={MAIN_SITE_URL}
          className="mt-14 inline-flex h-12 items-center gap-2 rounded-full bg-navy px-6 text-[13px] font-medium text-white hover:bg-navy-deep"
        >
          {t('returnToMain')}
          <ExternalIcon width={15} height={15} />
        </a>
      </main>
    </div>
  )
}
