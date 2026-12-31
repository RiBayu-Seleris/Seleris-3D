import { create } from 'zustand'
import type { GalleryId } from '../content/galleries'
import type { Lang } from '../content/types'
import { prefersReducedMotion } from '../lib/motion'
import { detectQuality, type QualityTier } from '../lib/quality'
import type { StationId } from '../three/camera/SceneCameraConfig'
import type { ViewMode } from '../three/camera/thirdPerson'

export type Phase = 'loading' | 'intro' | 'entering' | 'atrium' | 'leaving' | 'outside'
export type Mode = 'guided' | 'free'
export type Overlay = 'none' | 'map' | 'timeline' | 'assistant'

const LANGUAGE_KEY = 'seleris-journey-language'
export const MAX_ACTIVE_GALLERIES = 3

const galleryUse = new Map<GalleryId, number>()
let galleryClock = 0

function retainGalleries(active: readonly GalleryId[], incoming: GalleryId): GalleryId[] {
  const next = [...active, incoming]
  while (next.length > MAX_ACTIVE_GALLERIES) {
    let oldest = 0
    for (let index = 1; index < next.length - 1; index += 1)
      if ((galleryUse.get(next[index]) ?? 0) < (galleryUse.get(next[oldest]) ?? 0)) oldest = index
    next.splice(oldest, 1)
  }
  return next
}

function initialLanguage(): Lang {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_KEY)
    if (stored === 'id' || stored === 'en') return stored
  } catch {
    return 'id'
  }
  return 'id'
}

interface ExperienceState {
  phase: Phase
  mode: Mode
  language: Lang
  station: StationId
  destination: StationId | null
  history: StationId[]
  visited: GalleryId[]
  overlay: Overlay
  welcomeOpen: boolean
  quality: QualityTier
  reducedMotion: boolean
  hovered: string | null
  fading: boolean
  contextLost: boolean
  walking: boolean
  liftRiding: boolean
  viewMode: ViewMode
  nearby: string | null
  panelHidden: boolean
  activeGalleries: GalleryId[]
  selectedYear: number | 'undated' | null
  selectedProduct: string | null
  selectedPerson: string | null
  selectedTechnology: 'sci' | 'sdv' | 'sdr'
  selectedRoadmap: string
  setPhase: (phase: Phase) => void
  setMode: (mode: Mode) => void
  setLanguage: (language: Lang) => void
  depart: (destination: StationId) => void
  arrive: (station: StationId, galleryId?: GalleryId, recordHistory?: boolean) => void
  cancelTravel: () => void
  popHistory: () => StationId | undefined
  setOverlay: (overlay: Overlay) => void
  setWelcomeOpen: (open: boolean) => void
  setQuality: (quality: QualityTier) => void
  setReducedMotion: (reduced: boolean) => void
  setHovered: (hovered: string | null) => void
  setFading: (fading: boolean) => void
  setContextLost: (lost: boolean) => void
  beginWalking: () => void
  setLiftRiding: (liftRiding: boolean) => void
  toggleViewMode: () => void
  setNearby: (nearby: string | null) => void
  setPanelHidden: (hidden: boolean) => void
  activateGallery: (id: GalleryId) => void
  selectYear: (year: number | 'undated' | null) => void
  selectProduct: (id: string | null) => void
  selectPerson: (id: string | null) => void
  selectTechnology: (id: 'sci' | 'sdv' | 'sdr') => void
  selectRoadmap: (key: string) => void
}

export const useExperience = create<ExperienceState>()((set, get) => ({
  phase: 'loading',
  mode: 'guided',
  language: initialLanguage(),
  station: 'exterior-establishing',
  destination: null,
  history: [],
  visited: [],
  overlay: 'none',
  welcomeOpen: false,
  quality: detectQuality(),
  reducedMotion: prefersReducedMotion(),
  hovered: null,
  fading: false,
  contextLost: false,
  walking: false,
  liftRiding: false,
  viewMode: 'third',
  nearby: null,
  panelHidden: false,
  activeGalleries: [],
  selectedYear: 2019,
  selectedProduct: null,
  selectedPerson: null,
  selectedTechnology: 'sci',
  selectedRoadmap: 'auto-claim',
  setPhase: (phase) => set({ phase }),
  setMode: (mode) => set({ mode }),
  setLanguage: (language) => {
    try {
      window.localStorage.setItem(LANGUAGE_KEY, language)
    } catch {
      set({ language })
      return
    }
    set({ language })
  },
  depart: (destination) => set({ destination, hovered: null, walking: false, nearby: null }),
  arrive: (station, galleryId, recordHistory = true) => {
    const state = get()
    const history =
      recordHistory && state.station !== station && state.station.startsWith('exterior') === false
        ? [...state.history, state.station].slice(-24)
        : state.history
    const visited =
      galleryId && !state.visited.includes(galleryId) ? [...state.visited, galleryId] : state.visited
    set({ station, destination: null, history, visited, walking: false, nearby: null, panelHidden: false })
  },
  cancelTravel: () => set({ destination: null }),
  popHistory: () => {
    const history = [...get().history]
    const previous = history.pop()
    set({ history })
    return previous
  },
  setOverlay: (overlay) => set({ overlay }),
  setWelcomeOpen: (welcomeOpen) => set({ welcomeOpen }),
  setQuality: (quality) => set({ quality }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setHovered: (hovered) => set({ hovered }),
  setFading: (fading) => set({ fading }),
  setContextLost: (contextLost) => set({ contextLost }),
  beginWalking: () =>
    set({ walking: true, destination: null, mode: 'free', welcomeOpen: false, nearby: null, hovered: null }),
  setLiftRiding: (liftRiding) => set({ liftRiding }),
  toggleViewMode: () => set({ viewMode: get().viewMode === 'third' ? 'first' : 'third' }),
  setNearby: (nearby) => set({ nearby }),
  setPanelHidden: (panelHidden) => set({ panelHidden }),
  activateGallery: (id) => {
    galleryClock += 1
    galleryUse.set(id, galleryClock)
    const active = get().activeGalleries
    if (active.includes(id)) return
    set({ activeGalleries: retainGalleries(active, id) })
  },
  selectYear: (selectedYear) => set({ selectedYear, panelHidden: false }),
  selectProduct: (selectedProduct) => set({ selectedProduct, panelHidden: false }),
  selectPerson: (selectedPerson) => set({ selectedPerson, panelHidden: false }),
  selectTechnology: (selectedTechnology) => set({ selectedTechnology, panelHidden: false }),
  selectRoadmap: (selectedRoadmap) => set({ selectedRoadmap, panelHidden: false }),
}))
