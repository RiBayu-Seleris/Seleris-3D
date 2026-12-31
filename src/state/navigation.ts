import type { GalleryId } from '../content/galleries'
import { keyframeEase } from '../lib/easing'
import type { StationId } from '../three/camera/SceneCameraConfig'
import { GUIDED_ROUTE, INTRO_DRIFT, STATIONS, galleryEntry } from '../three/camera/stations'
import { cameraDirector } from './cameraBridge'
import { useExperience, type Mode } from './experience'

const ENTER_EASE = keyframeEase([
  [0, 0],
  [0.4, 0.47],
  [0.62, 0.68],
  [0.9, 0.925],
  [1, 1],
])

const EXIT_EASE = keyframeEase([
  [0, 0],
  [0.12, 0.06],
  [0.4, 0.33],
  [0.62, 0.55],
  [1, 1],
])

const store = () => useExperience.getState()

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds))
}

function galleryOf(station: StationId): GalleryId | undefined {
  return STATIONS[station].galleryId
}

async function withFade(action: () => void): Promise<void> {
  store().setFading(true)
  await wait(240)
  action()
  await wait(80)
  store().setFading(false)
}

interface TravelSettings {
  duration?: number
  ease?: string | ((p: number) => number)
  recordHistory?: boolean
}

async function travel(station: StationId, options: TravelSettings = {}) {
  const director = cameraDirector()
  if (!director) return false
  const state = store()
  state.depart(station)
  const gallery = galleryOf(station)
  if (gallery) state.activateGallery(gallery)
  if (state.reducedMotion) {
    await withFade(() => director.place(STATIONS[station]))
    store().arrive(station, galleryOf(station), options.recordHistory)
    return true
  }
  const completed = await director.travelTo(STATIONS[station], options)
  if (completed) store().arrive(station, galleryOf(station), options.recordHistory)
  return completed
}

function routeIndex(station: StationId): number {
  return GUIDED_ROUTE.indexOf(station)
}

function activeStation(): StationId {
  const state = store()
  return state.destination ?? state.station
}

export const navigation = {
  beginIntro() {
    const state = store()
    state.setPhase('intro')
    const director = cameraDirector()
    director?.place(STATIONS[INTRO_DRIFT.from])
    if (state.reducedMotion) {
      director?.place(STATIONS[INTRO_DRIFT.to])
      state.arrive(INTRO_DRIFT.to)
      return
    }
    void travel(INTRO_DRIFT.to, { duration: INTRO_DRIFT.duration, ease: INTRO_DRIFT.ease })
  },

  async enter() {
    const state = store()
    if (state.phase !== 'intro' && state.phase !== 'outside') return
    state.setOverlay('none')
    state.setPhase('entering')
    const completed = await travel('atrium-arrival', { duration: 14, ease: ENTER_EASE })
    if (completed || store().station === 'atrium-arrival') {
      store().setPhase('atrium')
      store().setWelcomeOpen(true)
    }
  },

  async skipIntro() {
    const state = store()
    if (state.phase !== 'intro' && state.phase !== 'outside' && state.phase !== 'entering') return
    await withFade(() => cameraDirector()?.place(STATIONS['atrium-arrival']))
    store().arrive('atrium-arrival')
    store().setPhase('atrium')
    store().setWelcomeOpen(true)
  },

  async skipTransition() {
    const director = cameraDirector()
    if (!director?.traveling || director.locked) return
    if (store().phase === 'intro') {
      director.skip()
      return
    }
    await withFade(() => director.skip())
  },

  chooseMode(mode: Mode) {
    const state = store()
    state.setMode(mode)
    state.setWelcomeOpen(false)
    if (mode === 'guided') navigation.next()
  },

  canNavigate(): boolean {
    return store().phase === 'atrium' && !cameraDirector()?.locked
  },

  async goTo(station: StationId, recordHistory = true) {
    const state = store()
    if (!navigation.canNavigate()) return
    state.setOverlay('none')
    state.setWelcomeOpen(false)
    if (station === state.station && !state.destination && !state.walking) return
    await travel(station, { recordHistory })
  },

  goToGallery(id: GalleryId) {
    void navigation.goTo(galleryEntry(id))
  },

  next() {
    const index = routeIndex(activeStation())
    const nextIndex = index < 0 ? 0 : (index + 1) % GUIDED_ROUTE.length
    void navigation.goTo(GUIDED_ROUTE[nextIndex])
  },

  previous() {
    const state = store()
    if (state.mode === 'guided') {
      const index = routeIndex(activeStation())
      const previousIndex = index <= 0 ? 0 : index - 1
      void navigation.goTo(GUIDED_ROUTE[previousIndex])
      return
    }
    if (!navigation.canNavigate()) return
    const previous = state.popHistory()
    if (previous) void navigation.goTo(previous, false)
  },

  returnToAtrium() {
    void navigation.goTo('atrium-arrival')
  },

  async exit() {
    const state = store()
    if (state.phase !== 'atrium' || cameraDirector()?.locked) return
    state.setOverlay('none')
    state.setWelcomeOpen(false)
    state.setPhase('leaving')
    const completed = await travel('exterior-hero', { duration: 12, ease: EXIT_EASE })
    if (completed || store().station === 'exterior-hero') store().setPhase('outside')
  },

  openOverlay(overlay: 'map' | 'timeline' | 'assistant') {
    store().setOverlay(overlay)
  },

  standUp() {
    const state = store()
    if (state.phase !== 'atrium' || cameraDirector()?.locked) return
    state.setOverlay('none')
    state.setMode('free')
    cameraDirector()?.startWalk()
    state.beginWalking()
  },

  closeOverlay() {
    store().setOverlay('none')
  },

  guidedProgress(): number {
    const index = routeIndex(activeStation())
    return index < 0 ? 0 : index / (GUIDED_ROUTE.length - 1)
  },
}
