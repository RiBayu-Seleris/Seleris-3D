import type { SceneCameraConfig } from '../three/camera/SceneCameraConfig'

export interface TravelRequest {
  readonly duration?: number
  readonly ease?: string | ((progress: number) => number)
  readonly speedScale?: number
}

export interface DirectorHandle {
  readonly traveling: boolean
  readonly walking: boolean
  readonly locked: boolean
  travelTo(station: SceneCameraConfig, options?: TravelRequest): Promise<boolean>
  place(station: SceneCameraConfig): void
  skip(): void
  cancel(): void
  groundPosition(): [number, number]
  elevation(): number
  startWalk(): void
}

let handle: DirectorHandle | null = null

export function registerDirector(director: DirectorHandle): void {
  handle = director
}

export function cameraDirector(): DirectorHandle | null {
  return handle
}
