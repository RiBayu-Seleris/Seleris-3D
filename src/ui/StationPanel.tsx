import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { entriesForYear, MILESTONES } from '../content/milestones'
import { LEADERSHIP, LEADERSHIP_SOURCE, PHOTO_COLLECTIONS, personById } from '../content/people'
import { CLIENT_LOGOS, PARTNER_LOGOS } from '../content/network'
import { PRODUCTS, productById } from '../content/products'
import { ROADMAP, roadmapByKey } from '../content/roadmap'
import { TECHNOLOGIES } from '../content/technology'
import type { Lang } from '../content/types'
import { useExperience } from '../state/experience'
import { navigation } from '../state/navigation'
import { ASSISTANT_COPY } from '../content/assistant'
import { STATION_COPY, UI } from '../content/ui'
import { summonAssistant } from '../state/assistant'
import { STATIONS } from '../three/camera/stations'
import { elevatorLevel, elevatorStation } from '../three/hq/stations'
import { ArrowRightIcon, CloseIcon, DragIcon, ExternalIcon } from './Icons'
import { stationInfo, type StationInfo } from './stationInfo'
import { StatusBadge } from './StatusBadge'
import { useT } from './useT'

const YEARS: readonly (number | 'undated')[] = [2019, 2024, 2025, 2026, 2027, 2028, 'undated']

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`h-8 rounded-full border px-3 text-[11.5px] font-medium transition-colors ${
        active ? 'border-navy bg-navy text-white' : 'border-line bg-white/70 text-ink-soft hover:bg-white'
      }`}
    >
      {children}
    </button>
  )
}

function SourceLink({ label, url }: { label: string; url?: string }) {
  const t = useT()
  if (!url) return null
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="mt-4 inline-flex items-center gap-1 text-[11.5px] text-navy underline-offset-4 hover:underline"
    >
      {t('source')}: {label}
      <ExternalIcon width={12} height={12} />
    </a>
  )
}

function MilestonePanel({ language }: { language: Lang }) {
  const selected = useExperience((state) => state.selectedYear) ?? 2019
  const selectYear = useExperience((state) => state.selectYear)
  const t = useT()
  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-1.5">
        {YEARS.map((year) => (
          <Chip key={String(year)} active={year === selected} onClick={() => selectYear(year)}>
            {year === 'undated' ? t('undated') : year}
          </Chip>
        ))}
      </div>
      <ul className="mt-4 grid gap-3">
        {entriesForYear(selected).map((entry) => (
          <li key={entry.id} className="rounded-2xl border border-line/70 bg-white/60 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={entry.status} />
              {entry.period ? <span className="text-[11px] text-muted">{entry.period}</span> : null}
            </div>
            <p className="mt-1.5 text-[13.5px] font-medium text-ink">{entry.title[language]}</p>
            <p className="text-[12px] leading-relaxed text-muted">{entry.description[language]}</p>
            {entry.reference ? (
              <p className="mt-1 text-[11px] text-muted">
                {t('reference')}: <span className="text-ink-soft">{entry.reference}</span>
              </p>
            ) : null}
            {entry.dateNote ? <p className="mt-0.5 text-[11px] text-[#8a5a12]">{entry.dateNote[language]}</p> : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

function CertificatePanel({ language }: { language: Lang }) {
  const t = useT()
  const items = MILESTONES.filter((item) => item.kind === 'certification' || item.kind === 'award' || item.kind === 'registration')
  return (
    <ul className="mt-4 grid gap-2.5">
      {items.map((item) => (
        <li key={item.id} className="rounded-2xl border border-line/70 bg-white/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-ink">{item.title[language]}</p>
            <StatusBadge status={item.status} />
          </div>
          <p className="text-[12px] text-muted">{item.description[language]}</p>
          {item.reference ? (
            <p className="mt-1 text-[11px] text-muted">
              {t('reference')}: <span className="text-ink-soft">{item.reference}</span>
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

function ProductPanel({ language }: { language: Lang }) {
  const selectedId = useExperience((state) => state.selectedProduct)
  const selectProduct = useExperience((state) => state.selectProduct)
  const product = selectedId ? productById(selectedId) : undefined
  const t = useT()
  return (
    <div className="mt-4">
      {product ? (
        <div className="rounded-2xl border border-line/70 bg-white/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[16px] font-semibold text-ink">{product.name}</p>
            <StatusBadge status={product.status} />
          </div>
          <p className="mt-1 text-[12.5px] font-medium" style={{ color: product.color }}>
            {product.tagline[language]}
          </p>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{product.description[language]}</p>
          <a
            href={product.url}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-navy px-4 text-[12px] font-medium text-white hover:bg-navy-deep"
          >
            {language === 'id' ? 'Kunjungi situs produk' : 'Visit product site'}
            <ExternalIcon width={14} height={14} />
          </a>
        </div>
      ) : (
        <p className="text-[12.5px] text-muted">{t('clickToOpen')}</p>
      )}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {PRODUCTS.map((item) => (
          <Chip key={item.id} active={item.id === selectedId} onClick={() => selectProduct(item.id)}>
            {item.name}
          </Chip>
        ))}
      </div>
    </div>
  )
}

function PeoplePanel() {
  const selectedId = useExperience((state) => state.selectedPerson)
  const selectPerson = useExperience((state) => state.selectPerson)
  const person = selectedId ? personById(selectedId) : undefined
  return (
    <div className="mt-4">
      {person ? (
        <div className="flex items-center gap-3 rounded-2xl border border-line/70 bg-white/70 p-3">
          <img src={person.photo} alt={person.name} className="h-14 w-14 rounded-xl object-cover" />
          <div>
            <p className="text-[14px] font-semibold text-ink">{person.name}</p>
            <p className="text-[12px] text-muted">{person.position}</p>
          </div>
        </div>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {LEADERSHIP.map((item) => (
          <Chip key={item.id} active={item.id === selectedId} onClick={() => selectPerson(item.id)}>
            {item.name}
          </Chip>
        ))}
      </div>
      <SourceLink label={LEADERSHIP_SOURCE.label} url={LEADERSHIP_SOURCE.url} />
    </div>
  )
}

function MomentsPanel({ language }: { language: Lang }) {
  return (
    <ul className="mt-4 grid gap-2.5">
      {PHOTO_COLLECTIONS.map((collection) => (
        <li key={collection.id} className="rounded-2xl border border-dashed border-[#b8c4ce] bg-white/50 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-ink">{collection.title[language]}</p>
            <StatusBadge status={collection.status} />
          </div>
          <p className="mt-1 text-[12px] text-muted">{collection.description[language]}</p>
          {collection.photos[0] ? <img src={collection.photos[0]} alt={collection.title[language]} className="mt-2 w-full rounded-xl" /> : null}
        </li>
      ))}
    </ul>
  )
}

function TechnologyPanel({ language }: { language: Lang }) {
  const selected = useExperience((state) => state.selectedTechnology)
  const selectTechnology = useExperience((state) => state.selectTechnology)
  const technology = TECHNOLOGIES.find((item) => item.id === selected) ?? TECHNOLOGIES[0]
  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-1.5">
        {TECHNOLOGIES.map((item) => (
          <Chip key={item.id} active={item.id === selected} onClick={() => selectTechnology(item.id)}>
            {item.code}
          </Chip>
        ))}
      </div>
      <p className="mt-4 text-[15px] font-semibold text-ink">{technology.name}</p>
      <ol className="mt-2 grid gap-2.5">
        {technology.steps.map((step, index) => (
          <li key={step.title.en} className="rounded-2xl border border-line/70 bg-white/60 p-3">
            <p className="text-[12.5px] font-medium text-ink">
              <span className="mr-2 text-navy tabular-nums">{String(index + 1).padStart(2, '0')}</span>
              {step.title[language]}
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">{step.body[language]}</p>
          </li>
        ))}
      </ol>
      <SourceLink label={`seleris.ai — ${technology.name}`} url={technology.url} />
    </div>
  )
}

function LogoPanel({ logos }: { logos: readonly string[] }) {
  return (
    <div className="mt-4 grid grid-cols-3 gap-2">
      {logos.map((logo) => (
        <div key={logo} className="grid h-12 place-items-center rounded-xl border border-line/70 bg-white p-1.5">
          <img src={logo} alt="" className="max-h-full max-w-full object-contain" />
        </div>
      ))}
    </div>
  )
}

function RoadmapPanel({ language }: { language: Lang }) {
  const selected = useExperience((state) => state.selectedRoadmap)
  const selectRoadmap = useExperience((state) => state.selectRoadmap)
  const item = roadmapByKey(selected) ?? ROADMAP[0]
  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-1.5">
        {ROADMAP.map((entry) => (
          <Chip key={entry.key} active={entry.key === item.key} onClick={() => selectRoadmap(entry.key)}>
            {entry.year}
            {entry.quarter ? ` Q${entry.quarter}` : ''}
          </Chip>
        ))}
      </div>
      <div className="mt-4 rounded-2xl border border-line/70 bg-white/70 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[15px] font-semibold text-ink">{item.title[language]}</p>
          <StatusBadge status="roadmap" />
        </div>
        <p className="mt-0.5 text-[12.5px] font-medium text-navy">{item.subtitle[language]}</p>
        <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{item.description[language]}</p>
        <ul className="mt-3 grid gap-2">
          {item.points.map((point) => (
            <li key={point.title.en} className="text-[12px] leading-relaxed text-muted">
              <span className="font-medium text-ink">{point.title[language]}.</span> {point.description[language]}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function SeatPanel({ language }: { language: Lang }) {
  return (
    <div className="mt-5 flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => navigation.standUp()}
        className="flex h-11 items-center gap-2 rounded-full bg-navy px-5 text-[12.5px] font-medium text-white hover:bg-navy-deep"
      >
        {UI.standUp[language]}
      </button>
      <button
        type="button"
        onClick={() => summonAssistant()}
        className="flex h-11 items-center gap-2 rounded-full border border-line bg-white/70 px-5 text-[12.5px] font-medium text-ink hover:bg-white"
      >
        {ASSISTANT_COPY.callAssistant[language]}
      </button>
    </div>
  )
}

function ElevatorPanel({ language }: { language: Lang }) {
  const station = useExperience((state) => state.destination ?? state.station)
  const current = elevatorLevel(station)
  return (
    <div className="mt-4 grid gap-1.5" role="group" aria-label={UI.chooseFloor[language]}>
      {([2, 1, 0] as const).map((level) => {
        const copy = STATION_COPY[(['floor1', 'floor2', 'floor3'] as const)[level]]
        const here = level === current
        return (
          <button
            key={level}
            type="button"
            onClick={() => void navigation.goTo(elevatorStation(level))}
            aria-current={here ? 'true' : undefined}
            className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors ${
              here ? 'bg-[#d9f1f8]' : 'bg-white/60 hover:bg-white'
            }`}
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy text-[14px] font-semibold text-white">
              {level + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-medium text-ink">{copy.title[language]}</span>
              <span className="block truncate text-[11.5px] text-muted">{here ? UI.youAreHere[language] : copy.body[language]}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

function InfoContent({ info, language }: { info: StationInfo; language: Lang }) {
  const t = useT()
  return (
    <>
      <p className="eyebrow pr-8">{info.eyebrow}</p>
      <div className="mt-3 flex items-start justify-between gap-3">
        <h2 className="text-[19px] leading-snug font-semibold text-ink short:text-[16px]">{info.title}</h2>
        {info.status && info.status !== 'verified' ? <StatusBadge status={info.status} /> : null}
      </div>
      {info.body ? <p className="mt-2 text-[13px] leading-relaxed text-muted">{info.body}</p> : null}
      {info.paragraphs?.map((paragraph) => (
        <p key={paragraph.slice(0, 32)} className="mt-3 text-[13px] leading-relaxed text-ink-soft">
          {paragraph}
        </p>
      ))}
      {info.notes?.map((note) => (
        <div key={note.text.slice(0, 32)} className="mt-3 rounded-2xl border border-dashed border-[#b8c4ce] bg-white/50 p-3">
          <StatusBadge status={note.status} />
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{note.text}</p>
        </div>
      ))}
      {info.panel === 'milestones' ? <MilestonePanel language={language} /> : null}
      {info.panel === 'certificates' ? <CertificatePanel language={language} /> : null}
      {info.panel === 'products' ? <ProductPanel language={language} /> : null}
      {info.panel === 'people' ? <PeoplePanel /> : null}
      {info.panel === 'moments' ? <MomentsPanel language={language} /> : null}
      {info.panel === 'technology' ? <TechnologyPanel language={language} /> : null}
      {info.panel === 'partners' ? <LogoPanel logos={PARTNER_LOGOS} /> : null}
      {info.panel === 'clients' ? <LogoPanel logos={CLIENT_LOGOS} /> : null}
      {info.panel === 'roadmap' ? <RoadmapPanel language={language} /> : null}
      {info.panel === 'elevator' ? <ElevatorPanel language={language} /> : null}
      {info.panel === 'seat' ? <SeatPanel language={language} /> : null}
      {info.portal && info.gallery ? (
        <button
          type="button"
          onClick={() => info.gallery && navigation.goToGallery(info.gallery.id)}
          className="mt-5 flex h-11 items-center gap-2 rounded-full bg-navy px-5 text-[12.5px] font-medium text-white hover:bg-navy-deep"
        >
          {t('enterGallery')}
          <ArrowRightIcon width={16} height={16} />
        </button>
      ) : null}
      {info.source ? <SourceLink label={info.source.label} url={info.source.url} /> : null}
    </>
  )
}

export function StationPanel() {
  const phase = useExperience((state) => state.phase)
  const station = useExperience((state) => state.station)
  const destination = useExperience((state) => state.destination)
  const welcomeOpen = useExperience((state) => state.welcomeOpen)
  const overlay = useExperience((state) => state.overlay)
  const mode = useExperience((state) => state.mode)
  const language = useExperience((state) => state.language)
  const walking = useExperience((state) => state.walking)
  const panelHidden = useExperience((state) => state.panelHidden)
  const setPanelHidden = useExperience((state) => state.setPanelHidden)
  const t = useT()
  const info = stationInfo(station, language)
  const copy = STATIONS[station].copy
  const visible =
    phase === 'atrium' &&
    destination === null &&
    overlay === 'none' &&
    !walking &&
    info.panel !== 'finale' &&
    (welcomeOpen || !panelHidden)

  return (
    <AnimatePresence mode="wait">
      {visible ? (
        <motion.aside
          key={welcomeOpen ? 'welcome' : station}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8, transition: { duration: 0.2 } }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className={`glass-panel fixed inset-x-4 z-20 overflow-y-auto overscroll-contain rounded-3xl p-5 sm:inset-x-6 sm:p-6 md:right-auto md:left-8 md:w-[390px] lg:top-1/2 lg:bottom-auto lg:left-10 lg:max-h-[72vh] lg:-translate-y-1/2 short:top-[4.4rem]! short:right-4! short:bottom-[5.6rem]! short:left-auto! short:max-h-none! short:w-[min(360px,46vw)]! short:p-4! ${
            welcomeOpen ? 'bottom-[5.5rem] max-h-[52vh] sm:bottom-28' : 'top-[4.6rem] max-h-[38vh] sm:top-auto sm:bottom-28 sm:max-h-[52vh]'
          }`}
          aria-live="polite"
        >
          {welcomeOpen ? null : (
            <button
              type="button"
              onClick={() => setPanelHidden(true)}
              aria-label={t('hidePanel')}
              className="absolute top-3 right-3 grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-white hover:text-ink"
            >
              <CloseIcon width={16} height={16} />
            </button>
          )}
          {welcomeOpen ? (
            <>
              <p className="eyebrow">{t('atrium')}</p>
              <h2 className="mt-3 text-[19px] leading-snug font-semibold text-ink short:mt-2 short:text-[16px]">{t('welcomeTitle')}</h2>
              <p className="mt-3 text-[13.5px] leading-relaxed text-muted short:mt-1.5 short:text-[12px]">{t('welcomeBody')}</p>
              <div className="mt-6 grid gap-2.5 short:mt-3 short:grid-cols-2 short:gap-2">
                <button
                  type="button"
                  onClick={() => navigation.chooseMode('guided')}
                  className="flex h-12 items-center justify-between rounded-full bg-navy px-5 text-[13px] font-medium text-white transition-colors hover:bg-navy-deep short:h-10 short:px-4 short:text-[12px]"
                >
                  {t('guidedJourney')}
                  <ArrowRightIcon />
                </button>
                <button
                  type="button"
                  onClick={() => navigation.chooseMode('free')}
                  className="flex h-12 items-center justify-between rounded-full border border-line bg-white/70 px-5 text-[13px] font-medium text-ink transition-colors hover:bg-white short:h-10 short:px-4 short:text-[12px]"
                >
                  {t('freeExploration')}
                  <DragIcon width={16} height={16} />
                </button>
              </div>
            </>
          ) : (
            <>
              <InfoContent info={info} language={language} />
              {copy === 'timeline' || copy === 'map' ? (
                <button
                  type="button"
                  onClick={() => navigation.openOverlay(copy)}
                  className="mt-5 flex h-11 items-center gap-2 rounded-full bg-navy px-5 text-[12.5px] font-medium text-white hover:bg-navy-deep"
                >
                  {copy === 'timeline' ? t('journeyTimeline') : t('museumMap')}
                  <ArrowRightIcon width={16} height={16} />
                </button>
              ) : null}
              {mode === 'free' && copy === 'arrival' ? (
                <p className="mt-4 flex items-start gap-2 text-[12px] leading-relaxed text-muted">
                  <DragIcon width={15} height={15} className="mt-0.5 shrink-0" />
                  {t('freeHint')}
                </p>
              ) : null}
            </>
          )}
        </motion.aside>
      ) : null}
    </AnimatePresence>
  )
}

