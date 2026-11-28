import { useEffect } from 'react'

export function SwipeGuard() {
  useEffect(() => {
    const guard = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
      if (event.cancelable) event.preventDefault()
    }
    window.addEventListener('wheel', guard, { passive: false, capture: true })
    return () => window.removeEventListener('wheel', guard, { capture: true })
  }, [])
  return null
}
