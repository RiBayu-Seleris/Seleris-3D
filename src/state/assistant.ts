import { create } from 'zustand'
import type { Vec3 } from '../lib/math'
import { STATIONS } from '../three/camera/stations'
import { isSeat } from '../three/hq/stations'
import { useExperience } from './experience'

export type AssistantMode = 'home' | 'visiting' | 'talking' | 'returning'

interface AssistantState {
  mode: AssistantMode
  target: Vec3 | null
  greeted: boolean
  visit: (target: Vec3) => void
  arrive: () => void
  release: () => void
  rest: () => void
}

export const useAssistant = create<AssistantState>((set) => ({
  mode: 'home',
  target: null,
  greeted: false,
  visit: (target) => set({ mode: 'visiting', target, greeted: true }),
  arrive: () => {
    set({ mode: 'talking' })
    useExperience.getState().setOverlay('assistant')
  },
  release: () => set({ mode: 'returning', target: null }),
  rest: () => set({ mode: 'home' }),
}))

export function summonAssistant(): void {
  const experience = useExperience.getState()
  if (!isSeat(experience.station)) {
    experience.setOverlay('assistant')
    return
  }
  const config = STATIONS[experience.station]
  const [px, , pz] = config.position
  const [tx, , tz] = config.target
  const length = Math.hypot(tx - px, tz - pz) || 1
  useAssistant.getState().visit([px + ((tx - px) / length) * 2.1, 1.3, pz + ((tz - pz) / length) * 2.1])
}
