export const PORTRAIT_BLOCK_QUERY = '(orientation: portrait) and (max-width: 1023px) and (pointer: coarse)'

interface LockableOrientation {
  lock?: (orientation: 'landscape') => Promise<void>
}

export function canRequestLandscape(): boolean {
  return typeof document !== 'undefined' && typeof document.documentElement.requestFullscreen === 'function'
}

export async function requestLandscape(): Promise<void> {
  if (!window.matchMedia('(pointer: coarse)').matches || window.innerWidth >= 1024) return
  try {
    if (!document.fullscreenElement && canRequestLandscape()) {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    }
    await (screen.orientation as ScreenOrientation & LockableOrientation).lock?.('landscape')
  } catch {
    return
  }
}
