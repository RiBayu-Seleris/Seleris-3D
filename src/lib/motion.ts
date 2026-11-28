const QUERY = '(prefers-reduced-motion: reduce)'

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(QUERY).matches
}

export function watchReducedMotion(onChange: (reduced: boolean) => void): () => void {
  const media = window.matchMedia(QUERY)
  const listener = (event: MediaQueryListEvent) => onChange(event.matches)
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}
