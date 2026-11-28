import { LANGS } from '../content/types'
import { useExperience } from '../state/experience'
import { useT } from './useT'

export function LanguageToggle() {
  const language = useExperience((state) => state.language)
  const setLanguage = useExperience((state) => state.setLanguage)
  const t = useT()
  return (
    <div role="group" aria-label={t('language')} className="glass-panel flex rounded-full p-1">
      {LANGS.map((lang) => (
        <button
          key={lang}
          type="button"
          onClick={() => setLanguage(lang)}
          aria-pressed={language === lang}
          className={`h-8 min-w-10 rounded-full px-3 text-[11px] font-semibold tracking-[0.16em] uppercase transition-colors ${
            language === lang ? 'bg-navy text-white' : 'text-muted hover:text-ink'
          }`}
        >
          {lang}
        </button>
      ))}
    </div>
  )
}
