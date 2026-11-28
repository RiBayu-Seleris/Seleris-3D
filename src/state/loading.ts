import { create } from 'zustand'
import type { UiKey } from '../content/ui'

export type LoadingTask = 'engine' | 'typography' | 'architecture' | 'materials' | 'lighting'

export const LOADING_TASKS: readonly { task: LoadingTask; weight: number; label: UiKey }[] = [
  { task: 'engine', weight: 34, label: 'loadingEngine' },
  { task: 'typography', weight: 16, label: 'loadingTypography' },
  { task: 'architecture', weight: 20, label: 'loadingArchitecture' },
  { task: 'materials', weight: 22, label: 'loadingMaterials' },
  { task: 'lighting', weight: 8, label: 'loadingLighting' },
]

interface LoadingState {
  done: Readonly<Record<LoadingTask, boolean>>
  error: string | null
  complete: (task: LoadingTask) => void
  fail: (message: string) => void
}

export const useLoading = create<LoadingState>()((set) => ({
  done: { engine: false, typography: false, architecture: false, materials: false, lighting: false },
  error: null,
  complete: (task) => set((state) => (state.done[task] ? state : { done: { ...state.done, [task]: true } })),
  fail: (message) => set({ error: message }),
}))

export function loadingProgress(done: Readonly<Record<LoadingTask, boolean>>): number {
  const total = LOADING_TASKS.reduce((sum, item) => sum + item.weight, 0)
  const finished = LOADING_TASKS.reduce((sum, item) => sum + (done[item.task] ? item.weight : 0), 0)
  return finished / total
}

export function currentLoadingLabel(done: Readonly<Record<LoadingTask, boolean>>): UiKey | null {
  return LOADING_TASKS.find((item) => !done[item.task])?.label ?? null
}
