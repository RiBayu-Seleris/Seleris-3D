import { create } from 'zustand'

export type RealtimeStatus = 'off' | 'connecting' | 'online' | 'retrying'

interface RealtimeState {
  status: RealtimeStatus
  zoneId: string | null
  setStatus: (status: RealtimeStatus, zoneId?: string | null) => void
}

export const useRealtime = create<RealtimeState>()((set) => ({
  status: 'off',
  zoneId: null,
  setStatus: (status, zoneId = null) => set({ status, zoneId }),
}))

export const REALTIME_URL: string | undefined = import.meta.env.VITE_REALTIME_URL || undefined
