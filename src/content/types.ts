export type Lang = 'id' | 'en'

export type Localized = Readonly<Record<Lang, string>>

export type ContentStatus = 'verified' | 'needs-confirmation' | 'placeholder' | 'roadmap'

export interface SourceNote {
  readonly label: string
  readonly url?: string
}

export const LANGS: readonly Lang[] = ['id', 'en']

export function localize(value: Localized, lang: Lang): string {
  return value[lang]
}
