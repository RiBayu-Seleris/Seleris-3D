const NAME_KEY = 'seleris-journey-guest-name'

export function guestName(language: 'id' | 'en'): string {
  const prefix = language === 'id' ? 'Tamu' : 'Guest'
  try {
    const stored = window.localStorage.getItem(NAME_KEY)
    if (stored) return stored
    const name = `${prefix} ${Math.floor(1000 + Math.random() * 9000)}`
    window.localStorage.setItem(NAME_KEY, name)
    return name
  } catch {
    return `${prefix} ${Math.floor(1000 + Math.random() * 9000)}`
  }
}
