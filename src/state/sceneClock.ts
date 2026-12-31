import { create } from 'zustand'
import type { DayPhase } from '../lib/daylight'

interface SceneClockState {
  hours: number
  minutes: number
  phase: DayPhase
  publish: (hours: number, minutes: number, phase: DayPhase) => void
}

export const useSceneClock = create<SceneClockState>()((set, get) => ({
  hours: 12,
  minutes: 0,
  phase: 'day',
  publish: (hours, minutes, phase) => {
    const current = get()
    if (current.hours === hours && current.minutes === minutes && current.phase === phase) return
    set({ hours, minutes, phase })
  },
}))
