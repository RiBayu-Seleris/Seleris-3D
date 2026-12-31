import { useEffect } from 'react'
import { cameraDirector } from '../state/cameraBridge'
import { useExperience } from '../state/experience'
import { navigation } from '../state/navigation'
import { MOVEMENT_KEYS, pressKey, releaseAll, releaseKey } from '../state/walkInput'

export function KeyboardShortcuts() {
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      const state = useExperience.getState()
      if (event.key === 'Escape') {
        if (state.overlay !== 'none') navigation.closeOverlay()
        else if (cameraDirector()?.traveling) void navigation.skipTransition()
        return
      }
      if (state.phase !== 'atrium' || state.overlay !== 'none') return
      if (MOVEMENT_KEYS.has(event.code)) {
        if (event.code.startsWith('Arrow')) event.preventDefault()
        pressKey(event.code)
        return
      }
      if (event.key.toLowerCase() === 'm') navigation.openOverlay('map')
      else if (event.key.toLowerCase() === 't') navigation.openOverlay('timeline')
      else if (event.key.toLowerCase() === 'n') navigation.next()
      else if (event.key.toLowerCase() === 'v') state.toggleViewMode()
    }
    const up = (event: KeyboardEvent) => releaseKey(event.code)
    const blur = () => releaseAll()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [])
  return null
}
