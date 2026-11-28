import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { GALLERIES } from '../content/galleries'
import { STATION_COPY } from '../content/ui'
import { cameraDirector } from '../state/cameraBridge'
import { useExperience } from '../state/experience'
import { navigation } from '../state/navigation'
import { GALLERY_FRAMES, ROOM, galleryToWorld, type GalleryFrame } from '../three/architecture/galleries'
import { STATIONS } from '../three/camera/stations'
import { MEETING_ROOMS } from '../three/hq/layout'
import { HQ, levelOf, type HQLevel } from '../three/hq/plan'
import { elevatorStation } from '../three/hq/stations'
import { CheckIcon, CloseIcon, ExitIcon } from './Icons'
import { useT } from './useT'

const FLOORS = ['floor1', 'floor2', 'floor3'] as const

function roomPoints(frame: GalleryFrame): string {
  return [
    [frame.left, 0],
    [frame.right, 0],
    [frame.right, -ROOM.depth],
    [frame.left, -ROOM.depth],
  ]
    .map(([x, z]) => {
      const [wx, , wz] = galleryToWorld(frame, x, 0, z)
      return `${wx.toFixed(2)},${wz.toFixed(2)}`
    })
    .join(' ')
}

function roomCenter(frame: GalleryFrame): [number, number] {
  const [x, , z] = galleryToWorld(frame, (frame.left + frame.right) / 2, 0, -ROOM.depth / 2)
  return [x, z]
}

function FloorState({
  level,
  children,
}: {
  level: HQLevel
  children: (shown: HQLevel, setShown: (level: HQLevel) => void) => ReactNode
}) {
  const [shown, setShown] = useState<HQLevel>(level)
  return <>{children(shown, setShown)}</>
}

export function HQMap() {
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
  const director = cameraDirector()
  const live = walking ? director?.groundPosition() : undefined
  const px = live ? live[0] : current.position[0]
  const pz = live ? live[1] : current.position[2]
  const level = levelOf(walking && director ? director.elevation() : current.position[1])

  useEffect(() => {
    if (open) closeButton.current?.focus()
  }, [open])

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
            className="glass-panel relative grid max-h-[92vh] w-full max-w-[920px] gap-6 overflow-y-auto rounded-[28px] p-5 sm:p-7 md:grid-cols-[1.05fr_1fr] md:gap-8 short:max-h-[96dvh]! short:grid-cols-[auto_1fr]! short:gap-5! short:p-4!"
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
            <FloorState level={level}>
              {(shown, setShown) => {
                const rooms = GALLERY_FRAMES.filter((frame) => frame.level === shown)
                return (
                  <>
                    <div>
                      <div className="mb-4 flex gap-1.5" role="tablist" aria-label={t('museumMap')}>
                        {[2, 1, 0].map((floor) => (
                          <button
                            key={floor}
                            type="button"
                            role="tab"
                            aria-selected={shown === floor}
                            onClick={() => setShown(floor as HQLevel)}
                            className={`h-9 rounded-full px-4 text-[12.5px] font-medium transition-colors ${
                              shown === floor ? 'bg-navy text-white' : 'bg-white/70 text-ink-soft hover:bg-white'
                            }`}
                          >
                            {STATION_COPY[FLOORS[floor]].title[language].split(' · ')[0]}
                          </button>
                        ))}
                      </div>
                      <svg
                        viewBox="-35 -29 70 76"
                        className="mx-auto w-full max-w-[440px] short:h-[58dvh]! short:w-auto!"
                        role="img"
                        aria-label={t('museumMap')}
                      >
                        <rect
                          x={-HQ.halfWidth}
                          y={HQ.back}
                          width={HQ.halfWidth * 2}
                          height={HQ.front - HQ.back}
                          rx={0.8}
                          fill="#f7fafc"
                          stroke="#195279"
                          strokeWidth={0.45}
                        />
                        <circle r={HQ.voidRadius} fill="#eef6fa" stroke="#9fb4c4" strokeWidth={0.25} strokeDasharray="0.9 0.7" />
                        {shown === 0 ? (
                          <>
                            <circle r={5.8} fill="none" stroke="#16b5d8" strokeWidth={0.25} strokeDasharray="0.8 0.8" />
                            <line
                              x1={-HQ.smiHalfWidth}
                              y1={HQ.smiWallZ}
                              x2={HQ.smiHalfWidth}
                              y2={HQ.smiWallZ}
                              stroke="#195279"
                              strokeWidth={0.6}
                            />
                            <text y={HQ.smiWallZ - 1.4} textAnchor="middle" fontSize={1.6} letterSpacing={0.2} fill="#3a4652">
                              SMI AI SOLUTION
                            </text>
                            {MEETING_ROOMS.map((room) => (
                              <rect
                                key={`${room.x0}-${room.z0}`}
                                x={room.x0}
                                y={room.z0}
                                width={room.x1 - room.x0}
                                height={room.z1 - room.z0}
                                fill="#ffffff"
                                stroke="#c3d0da"
                                strokeWidth={0.2}
                              />
                            ))}
                            <g
                              role="button"
                              tabIndex={0}
                              aria-label={t('mainAtrium')}
                              className="cursor-pointer outline-none"
                              onClick={() => navigation.returnToAtrium()}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter') navigation.returnToAtrium()
                              }}
                            >
                              <text y={9.4} textAnchor="middle" fontSize={1.75} letterSpacing={0.2} fill="#195279">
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
                              <text y={HQ.front + 4.6} textAnchor="middle" fontSize={1.8} letterSpacing={0.24} fill="#5d6b78">
                                {`${t('entranceLabel')} · ${t('exitLabel')}`.toUpperCase()}
                              </text>
                              <path
                                d={`M -1.4 ${HQ.front + 1.2} L 0 ${HQ.front + 2.4} L 1.4 ${HQ.front + 1.2}`}
                                fill="none"
                                stroke="#5d6b78"
                                strokeWidth={0.3}
                              />
                            </g>
                          </>
                        ) : (
                          <>
                            <rect
                              x={-HQ.square}
                              y={-HQ.square}
                              width={HQ.square * 2}
                              height={HQ.square * 2}
                              fill="none"
                              stroke="#9fb4c4"
                              strokeWidth={0.3}
                            />
                            {rooms.map((frame) => {
                              const gallery = GALLERIES[frame.index]
                              const [cx, cz] = roomCenter(frame)
                              const isCurrent = currentGallery === gallery.id
                              const isVisited = visited.includes(gallery.id)
                              return (
                                <g
                                  key={frame.id}
                                  role="button"
                                  tabIndex={0}
                                  aria-label={`${gallery.number} ${gallery.title[language]}`}
                                  className="cursor-pointer outline-none [&:focus-visible>polygon]:stroke-cyan [&:hover>polygon]:fill-[#e2f4fa]"
                                  onClick={() => navigation.goToGallery(gallery.id)}
                                  onKeyDown={(event) => {
                                    if (event.key === 'Enter' || event.key === ' ') {
                                      event.preventDefault()
                                      navigation.goToGallery(gallery.id)
                                    }
                                  }}
                                >
                                  <polygon
                                    points={roomPoints(frame)}
                                    fill={isCurrent ? '#d9f1f8' : isVisited ? '#edf5f9' : '#ffffff'}
                                    stroke="#9fb4c4"
                                    strokeWidth={0.22}
                                    className="transition-colors"
                                  />
                                  <text x={cx} y={cz - 0.4} textAnchor="middle" fontSize={3.2} fontWeight={600} fill="#195279">
                                    {gallery.number}
                                  </text>
                                  <text
                                    x={cx}
                                    y={cz + 2.8}
                                    textAnchor="middle"
                                    fontSize={1.45}
                                    letterSpacing={0.14}
                                    fill="#3a4652"
                                  >
                                    {gallery.title[language].toUpperCase()}
                                  </text>
                                  {isVisited ? <circle cx={cx + 4} cy={cz - 1.5} r={1.1} fill="#16b5d8" /> : null}
                                </g>
                              )
                            })}
                          </>
                        )}
                        <g
                          role="button"
                          tabIndex={0}
                          aria-label={t('elevator')}
                          className="cursor-pointer outline-none"
                          onClick={() => void navigation.goTo(elevatorStation(shown))}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') void navigation.goTo(elevatorStation(shown))
                          }}
                        >
                          <circle
                            cx={HQ.elevatorX}
                            cy={HQ.elevatorZ}
                            r={HQ.elevatorRadius + 0.2}
                            fill="#ffffff"
                            stroke="#195279"
                            strokeWidth={0.35}
                          />
                          <text
                            x={HQ.elevatorX}
                            y={HQ.elevatorZ + 0.55}
                            textAnchor="middle"
                            fontSize={1.4}
                            fontWeight={600}
                            fill="#195279"
                          >
                            ⇅
                          </text>
                        </g>
                        {shown === level ? (
                          <>
                            <circle cx={px} cy={pz} r={2.4} fill="#16b5d8" opacity={0.22}>
                              <animate attributeName="r" values="1.6;3;1.6" dur="2.4s" repeatCount="indefinite" />
                            </circle>
                            <circle cx={px} cy={pz} r={1.05} fill="#16b5d8" stroke="#ffffff" strokeWidth={0.35} />
                          </>
                        ) : null}
                      </svg>
                    </div>
                    <div className="flex flex-col">
                      <p className="eyebrow">The Seleris Experience</p>
                      <h2 id="map-title" className="mt-3 text-[21px] font-semibold text-ink">
                        {t('museumMap')}
                      </h2>
                      <div className="mt-4 grid gap-4">
                        {[2, 1].map((floor) => (
                          <div key={floor}>
                            <p className="eyebrow">{STATION_COPY[FLOORS[floor]].title[language]}</p>
                            <ul className="mt-1.5 grid gap-1">
                              {GALLERY_FRAMES.filter((frame) => frame.level === floor).map((frame) => {
                                const gallery = GALLERIES[frame.index]
                                const isCurrent = currentGallery === gallery.id
                                const isVisited = visited.includes(gallery.id)
                                return (
                                  <li key={gallery.id}>
                                    <button
                                      type="button"
                                      onClick={() => navigation.goToGallery(gallery.id)}
                                      className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2 text-left transition-colors ${
                                        isCurrent ? 'bg-[#d9f1f8]' : 'hover:bg-white/80'
                                      }`}
                                    >
                                      <span className="w-7 text-[13px] font-semibold text-navy tabular-nums">
                                        {gallery.number}
                                      </span>
                                      <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink">
                                        {gallery.title[language]}
                                      </span>
                                      {isVisited ? (
                                        <span
                                          className="grid h-6 w-6 place-items-center rounded-full bg-cyan/15 text-cyan"
                                          title={t('visited')}
                                        >
                                          <CheckIcon width={14} height={14} />
                                        </span>
                                      ) : null}
                                    </button>
                                  </li>
                                )
                              })}
                            </ul>
                          </div>
                        ))}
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
                  </>
                )
              }}
            </FloorState>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
