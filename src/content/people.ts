import type { ContentStatus, Localized } from './types'

export interface Person {
  readonly id: string
  readonly name: string
  readonly position: string
  readonly photo: string
}

export const LEADERSHIP: readonly Person[] = [
  { id: 'rinaldi', name: 'Rinaldi Anwar', position: 'Founder & CEO', photo: 'media/people/rinaldi.webp' },
  { id: 'fendy', name: 'Fendy Setiawan', position: 'Chief Technology Officer', photo: 'media/people/fendy.webp' },
  { id: 'yudhi', name: 'Yudhi Novi', position: 'Chief Operating Officer', photo: 'media/people/yudhi.webp' },
  { id: 'rizal', name: 'Rizal Alfaridzi', position: 'Chief Product Officer', photo: 'media/people/rizal.webp' },
  { id: 'remzy', name: 'Remzy Ramazan', position: 'Chief Analytics Officer', photo: 'media/people/remzy.webp' },
  { id: 'harum', name: 'Harum Ananda', position: 'Chief Research Officer', photo: 'media/people/harum.webp' },
  { id: 'davva', name: 'M. Davva Alfaiz', position: 'VP Finance & Investment', photo: 'media/people/davva.webp' },
  { id: 'prof', name: 'Prof. Alhadi Bustamam', position: 'Senior Advisor', photo: 'media/people/prof.webp' },
  { id: 'benedicta', name: 'dr. Benedicta E.T, M.Kes', position: 'Senior Medical Advisor', photo: 'media/people/benedicta.webp' },
  { id: 'yurika', name: 'dr. Yurika Martalia', position: 'Medical Advisor', photo: 'media/people/yurika.webp' },
  { id: 'febi', name: 'dr. Febi Revia', position: 'Medical Advisor', photo: 'media/people/febi.webp' },
  { id: 'zahra', name: 'Zahra Ulfa', position: 'Marketing Manager', photo: 'media/people/zahra.webp' },
  { id: 'yusuf', name: 'Yusuf Rijal', position: 'Operation Manager', photo: 'media/people/yusuf.webp' },
  { id: 'jatra', name: 'Jatra Randura', position: 'Software Engineer', photo: 'media/people/jatra.webp' },
]

export const LEADERSHIP_SOURCE = { label: 'seleris.ai — Team', url: 'https://seleris.ai/about/teams' }

export const TEAM_PHOTO = {
  src: 'media/people/team-2025.webp',
  title: { id: 'Tim Kantor', en: 'Office Team' },
  caption: {
    id: 'Tim pengembang kami mengubah gagasan menjadi kode yang cepat, rapi, dan andal.',
    en: 'Our dev team turns ideas into working code fast, clean, and reliable.',
  },
  year: 2025,
} as const

export interface PhotoCollection {
  readonly id: 'gathering' | 'team' | 'collaboration' | 'partnership'
  readonly title: Localized
  readonly description: Localized
  readonly photos: readonly string[]
  readonly status: ContentStatus
}

export const PHOTO_COLLECTIONS: readonly PhotoCollection[] = [
  {
    id: 'gathering',
    title: { id: 'Kebersamaan', en: 'Company gatherings' },
    description: {
      id: '[PLACEHOLDER] Foto acara dan kebersamaan perusahaan — menunggu foto asli dari pemilik.',
      en: '[PLACEHOLDER] Company gathering photographs — awaiting original photos from the owner.',
    },
    photos: [],
    status: 'placeholder',
  },
  {
    id: 'team',
    title: { id: 'Tim Kantor 2025', en: 'Office Team 2025' },
    description: {
      id: 'Tim pengembang kami mengubah gagasan menjadi kode yang cepat, rapi, dan andal.',
      en: 'Our dev team turns ideas into working code fast, clean, and reliable.',
    },
    photos: ['media/people/team-2025.webp'],
    status: 'verified',
  },
  {
    id: 'collaboration',
    title: { id: 'Kolaborasi', en: 'Collaboration' },
    description: {
      id: '[PLACEHOLDER] Foto kolaborasi — menunggu foto asli dari pemilik.',
      en: '[PLACEHOLDER] Collaboration photographs — awaiting original photos from the owner.',
    },
    photos: [],
    status: 'placeholder',
  },
  {
    id: 'partnership',
    title: { id: 'Kemitraan', en: 'Partnerships' },
    description: {
      id: '[PLACEHOLDER] Dokumentasi kemitraan — menunggu dokumentasi asli dari pemilik.',
      en: '[PLACEHOLDER] Partnership documentation — awaiting original documentation from the owner.',
    },
    photos: [],
    status: 'placeholder',
  },
]

export function personById(id: string): Person | undefined {
  return LEADERSHIP.find((person) => person.id === id)
}
