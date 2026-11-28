import type { ContentStatus, Localized, SourceNote } from './types'

export type MilestoneKind =
  | 'founding'
  | 'certification'
  | 'award'
  | 'registration'
  | 'product'
  | 'partnership'
  | 'event'
  | 'roadmap'

export interface Milestone {
  readonly id: string
  readonly year: number | null
  readonly period?: string
  readonly kind: MilestoneKind
  readonly title: Localized
  readonly description: Localized
  readonly status: ContentStatus
  readonly dateNote?: Localized
  readonly reference?: string
  readonly source?: SourceNote
}

const ABOUT: SourceNote = { label: 'seleris.ai — About Company', url: 'https://seleris.ai/about/company' }
const CERTIFICATES: SourceNote = { label: 'seleris.ai — Certificates', url: 'https://seleris.ai/about/company' }
const ROADMAP: SourceNote = { label: 'seleris.ai — Innovation Roadmap', url: 'https://seleris.ai/about/innovation' }

const DATE_FROM_NUMBER: Localized = {
  id: 'Tahun dibaca dari nomor sertifikat; perlu dikonfirmasi pemilik.',
  en: 'Year read from the certificate number; needs owner confirmation.',
}

const DATE_UNKNOWN: Localized = {
  id: 'Tanggal terbit belum tersedia.',
  en: 'Issue date not yet available.',
}

export const MILESTONES: readonly Milestone[] = [
  {
    id: 'founded',
    year: 2019,
    kind: 'founding',
    title: { id: 'Seleris didirikan', en: 'Seleris is founded' },
    description: {
      id: 'PT Seleris Meditekno Internasional didirikan oleh para wirausahawan dan teknolog berpengalaman.',
      en: 'PT Seleris Meditekno Internasional is founded by experienced entrepreneurs and technologists.',
    },
    status: 'verified',
    source: ABOUT,
  },
  {
    id: 'award-dsc-ui',
    year: 2024,
    kind: 'award',
    title: { id: 'Best Innovation AI Solution for Insurance', en: 'Best Innovation AI Solution for Insurance' },
    description: {
      id: 'Penghargaan dari Data Science Center Universitas Indonesia atas pemanfaatan AI untuk underwriting asuransi jiwa dan kesehatan.',
      en: 'Awarded by the Data Science Center, Universitas Indonesia, for the use of AI in life and health insurance underwriting.',
    },
    status: 'needs-confirmation',
    dateNote: DATE_FROM_NUMBER,
    reference: 'SERT-030/UN2.F3.UKK.DSC/DSC-Seleris/4/2024',
    source: CERTIFICATES,
  },
  {
    id: 'pse-registration',
    year: 2024,
    kind: 'registration',
    title: { id: 'Terdaftar sebagai PSE', en: 'Registered as an Electronic System Provider' },
    description: {
      id: 'Resmi terdaftar sebagai Penyelenggara Sistem Elektronik (PSE).',
      en: 'Officially registered as an Electronic System Provider (PSE).',
    },
    status: 'needs-confirmation',
    dateNote: DATE_FROM_NUMBER,
    reference: '016827.01/DJAI.PSE/12/2024',
    source: CERTIFICATES,
  },
  {
    id: 'iso-27001',
    year: null,
    kind: 'certification',
    title: { id: 'ISO/IEC 27001:2022', en: 'ISO/IEC 27001:2022' },
    description: {
      id: 'Sertifikasi Sistem Manajemen Keamanan Informasi.',
      en: 'Information Security Management System certification.',
    },
    status: 'needs-confirmation',
    dateNote: DATE_UNKNOWN,
    reference: '2403150020501',
    source: CERTIFICATES,
  },
  {
    id: 'iso-9001',
    year: null,
    kind: 'certification',
    title: { id: 'ISO 9001:2015', en: 'ISO 9001:2015' },
    description: { id: 'Sertifikasi Sistem Manajemen Mutu.', en: 'Quality Management System certification.' },
    status: 'needs-confirmation',
    dateNote: DATE_UNKNOWN,
    reference: '2403290020101',
    source: CERTIFICATES,
  },
  {
    id: 'iso-20000',
    year: null,
    kind: 'certification',
    title: { id: 'ISO/IEC 20000', en: 'ISO/IEC 20000' },
    description: { id: 'Sertifikasi manajemen layanan TI.', en: 'IT service management certification.' },
    status: 'needs-confirmation',
    dateNote: DATE_UNKNOWN,
    reference: '2403150020502',
    source: CERTIFICATES,
  },
  {
    id: 'iso-13485',
    year: null,
    kind: 'certification',
    title: { id: 'ISO 13485:2016', en: 'ISO 13485:2016' },
    description: {
      id: 'Sertifikasi manajemen mutu perangkat lunak alat kesehatan.',
      en: 'Quality management certification for medical device software.',
    },
    status: 'needs-confirmation',
    dateNote: DATE_UNKNOWN,
    reference: 'JHSBDTCU20251105IDNMD1T3',
    source: CERTIFICATES,
  },
  {
    id: 'roadmap-auto-claim',
    year: 2025,
    period: 'Q3',
    kind: 'roadmap',
    title: { id: 'Seleris Auto Claim', en: 'Seleris Auto Claim' },
    description: { id: 'Revolusi klaim otomatis.', en: 'Automated claims revolution.' },
    status: 'roadmap',
    source: ROADMAP,
  },
  {
    id: 'roadmap-liexpose',
    year: 2025,
    period: 'Q4',
    kind: 'roadmap',
    title: { id: 'Seleris LieXpose', en: 'Seleris LieXpose' },
    description: { id: 'Deteksi kebenaran lewat suara.', en: 'Voice truth detection.' },
    status: 'roadmap',
    source: ROADMAP,
  },
  {
    id: 'roadmap-credit',
    year: 2026,
    period: 'Q1',
    kind: 'roadmap',
    title: { id: 'Seleris Credit', en: 'Seleris Credit' },
    description: {
      id: 'Inteligensi underwriting asuransi jiwa kredit berbasis AI.',
      en: 'AI-powered credit life underwriting intelligence.',
    },
    status: 'roadmap',
    source: ROADMAP,
  },
  {
    id: 'roadmap-propscan',
    year: 2026,
    period: 'Q2',
    kind: 'roadmap',
    title: { id: 'Seleris PropScan', en: 'Seleris PropScan' },
    description: { id: 'Revolusi penilaian properti.', en: 'Property assessment revolution.' },
    status: 'roadmap',
    source: ROADMAP,
  },
  {
    id: 'roadmap-fraudguard',
    year: 2026,
    period: 'Q3',
    kind: 'roadmap',
    title: { id: 'Seleris FraudGuard', en: 'Seleris FraudGuard' },
    description: {
      id: 'Rangkaian pencegahan fraud menyeluruh.',
      en: 'Comprehensive fraud prevention suite.',
    },
    status: 'roadmap',
    source: ROADMAP,
  },
  {
    id: 'roadmap-vitalscan',
    year: 2026,
    period: 'Q4',
    kind: 'roadmap',
    title: { id: 'Seleris VitalScan', en: 'Seleris VitalScan' },
    description: {
      id: 'Platform pemantauan kesehatan canggih.',
      en: 'Advanced health monitoring platform.',
    },
    status: 'roadmap',
    source: ROADMAP,
  },
  {
    id: 'roadmap-enterprise-suite',
    year: 2027,
    kind: 'roadmap',
    title: { id: 'Seleris Enterprise Suite', en: 'Seleris Enterprise Suite' },
    description: { id: 'Platform manajemen AI terintegrasi.', en: 'Integrated AI management platform.' },
    status: 'roadmap',
    source: ROADMAP,
  },
  {
    id: 'roadmap-intelligence-hub',
    year: 2028,
    kind: 'roadmap',
    title: { id: 'Seleris Intelligence Hub', en: 'Seleris Intelligence Hub' },
    description: {
      id: 'Platform keputusan strategis berbasis AI.',
      en: 'AI-powered strategic decision platform.',
    },
    status: 'roadmap',
    source: ROADMAP,
  },
  {
    id: 'placeholder-first-launch',
    year: null,
    kind: 'product',
    title: { id: '[PLACEHOLDER] Peluncuran produk pertama', en: '[PLACEHOLDER] First product launch' },
    description: {
      id: 'Isi tanggal, nama produk, dan dokumentasi peluncuran yang terverifikasi.',
      en: 'Add the verified date, product name, and launch documentation.',
    },
    status: 'placeholder',
  },
  {
    id: 'placeholder-partnership',
    year: null,
    kind: 'partnership',
    title: { id: '[PLACEHOLDER] Kemitraan strategis', en: '[PLACEHOLDER] Strategic partnership' },
    description: {
      id: 'Isi nama mitra, tahun, dan dokumentasi kemitraan yang terverifikasi.',
      en: 'Add the verified partner name, year, and partnership documentation.',
    },
    status: 'placeholder',
  },
]

export function timelineYears(): number[] {
  const years = new Set<number>()
  for (const milestone of MILESTONES) {
    if (milestone.year !== null && milestone.status !== 'placeholder') years.add(milestone.year)
  }
  return [...years].sort((a, b) => a - b)
}

export function entriesForYear(year: number | 'undated'): Milestone[] {
  return MILESTONES.filter((milestone) => (year === 'undated' ? milestone.year === null : milestone.year === year))
}
