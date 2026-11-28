import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { GALLERIES, type GalleryId } from '../content/galleries'
import { cameraDirector } from '../state/cameraBridge'
import { useExperience } from '../state/experience'
import { navigation } from '../state/navigation'
import { ATRIUM, GALLERY_SIDES, HALL, RING, circumradius, sideAngle } from '../three/architecture/plan'
import { STATIONS } from '../three/camera/stations'
import { CheckIcon, CloseIcon, ExitIcon } from './Icons'
import { useT } from './useT'

const DEG = Math.PI / 180

function point(radius: number, angle: number): string {
  return `${(Math.sin(angle) * radius).toFixed(3)},${(-Math.cos(angle) * radius).toFixed(3)}`
}

function polygon(inradius: number): string {
  const radius = circumradius(inradius)
  return Array.from({ length: 12 }, (_, index) => point(radius, (15 + index * 30) * DEG)).join(' ')
}

function wedge(center: number): string {
  const outer = RING.outerInradius
  const inner = ATRIUM.outerInradius
  return [
    point(outer, center - 30 * DEG),
    point(circumradius(outer), center - 15 * DEG),
    point(circumradius(outer), center + 15 * DEG),
    point(outer, center + 30 * DEG),
    point(inner, center + 30 * DEG),
    point(circumradius(inner), center + 15 * DEG),
    point(circumradius(inner), center - 15 * DEG),
    point(inner, center - 30 * DEG),
  ].join(' ')
}

export function MuseumMap() {
  const overlay = useExperience((state) => state.overlay)
  const station = useExperience((state) => state.station)
  const visited = useExperience((state) => state.visited)
  const language = useExperience((state) => state.language)
  const walking = useExperience((state) => state.walking)
  const closeButton = useRef<HTMLButtonElement>(null)
  const t = useT()
  const open = overlay === 'map'
  const current = STATIONS[station]
  const currentGallery = current.galleryId ?? null
  const live = walking ? cameraDirector()?.groundPosition() : undefined
  const px = live ? live[0] : current.position[0]
  const pz = live ? live[1] : current.position[2]

  useEffect(() => {
    if (open) closeButton.current?.focus()
  }, [open])

  const choose = (id: GalleryId) => navigation.goToGallery(id)

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="map"
          className="fixed inset-0 z-40 grid place-items-center bg-[#0f2233]/20 p-3 backdrop-blur-[3px] sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => navigation.closeOverlay()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="map-title"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
            className="glass-panel relative grid max-h-[92vh] w-full max-w-[920px] gap-6 overflow-y-auto rounded-[28px] p-5 sm:p-7 md:grid-cols-[1.05fr_1fr] md:gap-8"
          >
            <button
              ref={closeButton}
              type="button"
              onClick={() => navigation.closeOverlay()}
              aria-label={t('close')}
              className="absolute top-4 right-4 grid h-10 w-10 place-items-center rounded-full text-muted transition-colors hover:bg-white hover:text-ink"
            >
              <CloseIcon />
            </button>
            <svg viewBox="-39 -39 78 82" className="mx-auto w-full max-w-[440px]" role="img" aria-label={t('museumMap')}>
              <polygon points={polygon(RING.outerInradius)} fill="#f7fafc" stroke="#195279" strokeWidth={0.45} />
              {GALLERIES.map((gallery, index) => {
                const center = sideAngle(GALLERY_SIDES[index])
                const isCurrent = currentGallery === gallery.id
                const isVisited = visited.includes(gallery.id)
                return (
                  <g
                    key={gallery.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${gallery.number} ${gallery.title[language]}`}
                    className="cursor-pointer outline-none [&:focus-visible>polygon]:stroke-cyan [&:hover>polygon]:fill-[#e2f4fa]"
                    onClick={() => choose(gallery.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        choose(gallery.id)
                      }
                    }}
                  >
                    <polygon
                      points={wedge(center)}
                      fill={isCurrent ? '#d9f1f8' : isVisited ? '#edf5f9' : '#ffffff'}
                      stroke="#9fb4c4"
                      strokeWidth={0.22}
                      className="transition-colors"
                    />
                    <text
                      x={Math.sin(center) * 24.5}
                      y={-Math.cos(center) * 24.5 - 0.6}
                      textAnchor="middle"
                      fontSize={3.4}
                      fontWeight={600}
                      fill="#195279"
                    >
                      {gallery.number}
                    </text>
                    <text
                      x={Math.sin(center) * 24.5}
                      y={-Math.cos(center) * 24.5 + 3.2}
                      textAnchor="middle"
                      fontSize={1.75}
                      letterSpacing={0.18}
                      fill="#3a4652"
                    >
                      {gallery.title[language].toUpperCase()}
                    </text>
                    {isVisited ? (
                      <circle cx={Math.sin(center) * 24.5 + 4.4} cy={-Math.cos(center) * 24.5 - 1.7} r={1.2} fill="#16b5d8" />
                    ) : null}
                  </g>
                )
              })}
              <rect x={-HALL.halfWidth} y={ATRIUM.outerInradius} width={HALL.halfWidth * 2} height={RING.outerInradius - ATRIUM.outerInradius + 0.4} fill="#eef3f7" stroke="#9fb4c4" strokeWidth={0.22} />
              <g
                role="button"
                tabIndex={0}
                aria-label={t('mainAtrium')}
                className="cursor-pointer outline-none [&:hover>polygon]:fill-[#e2f4fa]"
                onClick={() => navigation.returnToAtrium()}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') navigation.returnToAtrium()
                }}
              >
                <polygon points={polygon(ATRIUM.inradius)} fill={currentGallery ? '#f3f7fa' : '#d9f1f8'} stroke="#195279" strokeWidth={0.35} />
                <circle r={5.6} fill="none" stroke="#16b5d8" strokeWidth={0.25} strokeDasharray="0.8 0.8" />
                <text y={-7.6} textAnchor="middle" fontSize={1.75} letterSpacing={0.2} fill="#3a4652">
                  {t('mainAtrium').toUpperCase()}
                </text>
              </g>
              <g
                role="button"
                tabIndex={0}
                aria-label={t('exitLabel')}
                className="cursor-pointer outline-none"
                onClick={() => void navigation.exit()}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') void navigation.exit()
                }}
              >
                <text y={RING.outerInradius + 4.6} textAnchor="middle" fontSize={1.8} letterSpacing={0.24} fill="#5d6b78">
                  {`${t('entranceLabel')} · ${t('exitLabel')}`.toUpperCase()}
                </text>
                <path d={`M -1.4 ${RING.outerInradius + 1.4} L 0 ${RING.outerInradius + 2.6} L 1.4 ${RING.outerInradius + 1.4}`} fill="none" stroke="#5d6b78" strokeWidth={0.3} />
              </g>
              <circle cx={px} cy={pz} r={2.4} fill="#16b5d8" opacity={0.22}>
                <animate attributeName="r" values="1.6;3;1.6" dur="2.4s" repeatCount="indefinite" />
              </circle>
              <circle cx={px} cy={pz} r={1.05} fill="#16b5d8" stroke="#ffffff" strokeWidth={0.35} />
            </svg>
            <div className="flex flex-col">
              <p className="eyebrow">The Seleris Experience</p>
              <h2 id="map-title" className="mt-3 text-[21px] font-semibold text-ink">
                {t('museumMap')}
              </h2>
              <ul className="mt-5 grid gap-1.5">
                {GALLERIES.map((gallery) => {
                  const isCurrent = currentGallery === gallery.id
                  const isVisited = visited.includes(gallery.id)
                  return (
                    <li key={gallery.id}>
                      <button
                        type="button"
                        onClick={() => choose(gallery.id)}
                        className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors ${
                          isCurrent ? 'bg-[#d9f1f8]' : 'hover:bg-white/80'
                        }`}
                      >
                        <span className="w-7 text-[13px] font-semibold text-navy tabular-nums">{gallery.number}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-medium text-ink">{gallery.title[language]}</span>
                          <span className="block truncate text-[11.5px] text-muted">
                            {isCurrent ? t('current') : gallery.status === 'open' ? t('available') : t('inPreparation')}
                          </span>
                        </span>
                        {isVisited ? (
                          <span className="grid h-6 w-6 place-items-center rounded-full bg-cyan/15 text-cyan" title={t('visited')}>
                            <CheckIcon width={14} height={14} />
                          </span>
                        ) : null}
                      </button>
                    </li>
                  )
                })}
              </ul>
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[11.5px] text-muted">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-cyan" />
                  {t('current')}
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full border border-[#9fb4c4] bg-[#edf5f9]" />
                  {t('visited')}
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full border border-[#9fb4c4] bg-white" />
                  {t('available')}
                </span>
              </div>
              <div className="mt-auto flex flex-wrap gap-2 pt-6">
                <button
                  type="button"
                  onClick={() => navigation.returnToAtrium()}
                  className="h-11 rounded-full bg-navy px-5 text-[12.5px] font-medium text-white hover:bg-navy-deep"
                >
                  {t('returnToAtrium')}
                </button>
                <button
                  type="button"
                  onClick={() => void navigation.exit()}
                  className="flex h-11 items-center gap-2 rounded-full border border-line bg-white/70 px-5 text-[12.5px] font-medium text-ink hover:bg-white"
                >
                  <ExitIcon width={16} height={16} />
                  {t('exitExperience')}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
