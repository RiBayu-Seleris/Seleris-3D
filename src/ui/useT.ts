import type { Localized } from '../content/types'
import { UI, type UiKey } from '../content/ui'
import { useExperience } from '../state/experience'

export function useLanguage() {
  return useExperience((state) => state.language)
}

export function useT() {
  const language = useLanguage()
  return (key: UiKey) => UI[key][language]
}

export function useLocalize() {
  const language = useLanguage()
  return (value: Localized) => value[language]
}
