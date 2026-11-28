import { create } from 'zustand'
import type { GalleryId } from '../content/galleries'
import type { Lang } from '../content/types'
import { prefersReducedMotion } from '../lib/motion'
import { detectQuality, type QualityTier } from '../lib/quality'
import type { StationId } from '../three/camera/SceneCameraConfig'

export type Phase = 'loading' | 'intro' | 'entering' | 'atrium' | 'leaving' | 'outside'
export type Mode = 'guided' | 'free'
export type Overlay = 'none' | 'map' | 'timeline' | 'assistant'

const LANGUAGE_KEY = 'seleris-journey-language'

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
  arrive: (station: StationId, galleryId?: GalleryId) => void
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
  arrive: (station, galleryId) => {
    const state = get()
    const history =
      state.station !== station && state.station.startsWith('exterior') === false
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
  setNearby: (nearby) => set({ nearby }),
  setPanelHidden: (panelHidden) => set({ panelHidden }),
  activateGallery: (id) => {
    if (get().activeGalleries.includes(id)) return
    set({ activeGalleries: [...get().activeGalleries, id] })
  },
  selectYear: (selectedYear) => set({ selectedYear, panelHidden: false }),
  selectProduct: (selectedProduct) => set({ selectedProduct, panelHidden: false }),
  selectPerson: (selectedPerson) => set({ selectedPerson, panelHidden: false }),
  selectTechnology: (selectedTechnology) => set({ selectedTechnology, panelHidden: false }),
  selectRoadmap: (selectedRoadmap) => set({ selectedRoadmap, panelHidden: false }),
}))
