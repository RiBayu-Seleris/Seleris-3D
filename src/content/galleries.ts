import type { Localized } from './types'

export type GalleryId = 'beginning' | 'innovation' | 'milestones' | 'ecosystem' | 'people' | 'future'

export type GalleryStatus = 'in-preparation' | 'open'

export interface Gallery {
  readonly id: GalleryId
  readonly number: string
  readonly title: Localized
  readonly theme: Localized
  readonly summary: Localized
  readonly status: GalleryStatus
}

export const GALLERIES: readonly Gallery[] = [
  {
    id: 'beginning',
    number: '01',
    title: { id: 'Awal Cerita', en: 'The Beginning' },
    theme: { id: 'Dari mana kami mulai', en: 'Historical archive' },
    summary: {
      id: 'Kisah awal Seleris: siapa pendirinya, kapan berdiri, dan kenapa perusahaan ini dibangun.',
      en: 'Where Seleris began: the founder, the founding year, the first vision, and why the company was built.',
    },
    status: 'open',
  },
  {
    id: 'innovation',
    number: '02',
    title: { id: 'Dapur Inovasi', en: 'The Innovation' },
    theme: { id: 'Cara kerja AI kami', en: 'AI gallery' },
    summary: {
      id: 'Intip cara Seleris memakai AI dan machine learning untuk asuransi dan kesehatan.',
      en: 'How Seleris developed AI and machine learning for the insurance and healthcare industries.',
    },
    status: 'open',
  },
  {
    id: 'milestones',
    number: '03',
    title: { id: 'Momen Penting', en: 'The Milestones' },
    theme: { id: 'Perjalanan dari tahun ke tahun', en: 'Milestone wall' },
    summary: {
      id: 'Sertifikat, penghargaan, dan momen penting yang sudah terverifikasi, diurutkan per tahun.',
      en: 'Verified certifications, awards, and key events, arranged year by year.',
    },
    status: 'open',
  },
  {
    id: 'ecosystem',
    number: '04',
    title: { id: 'Keluarga Produk', en: 'Our Ecosystem' },
    theme: { id: 'Semua produk Seleris', en: 'Product installations' },
    summary: {
      id: 'Produk dan solusi Seleris yang saling terhubung dalam satu ekosistem.',
      en: 'Seleris products and solutions presented as one connected ecosystem.',
    },
    status: 'open',
  },
  {
    id: 'people',
    number: '05',
    title: { id: 'Kenalan dengan Tim', en: 'The People' },
    theme: { id: 'Orang-orang di balik Seleris', en: 'Photography gallery' },
    summary: {
      id: 'Wajah-wajah dan kebersamaan di balik perjalanan Seleris, dari foto asli perusahaan.',
      en: 'The faces and collaborations behind the Seleris journey, told through real company photographs.',
    },
    status: 'open',
  },
  {
    id: 'future',
    number: '06',
    title: { id: 'Langkah Berikutnya', en: 'The Future' },
    theme: { id: 'Rencana ke depan', en: 'Vision hall' },
    summary: {
      id: 'Akhir perjalanan: ke mana Seleris akan melangkah.',
      en: 'The closing chapter: where Seleris is heading next.',
    },
    status: 'open',
  },
]

export function galleryById(id: GalleryId): Gallery {
  const gallery = GALLERIES.find((item) => item.id === id)
  if (!gallery) throw new Error(`Unknown gallery: ${id}`)
  return gallery
}
