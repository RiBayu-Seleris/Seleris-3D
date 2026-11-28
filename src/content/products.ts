import type { ContentStatus, Localized } from './types'

export interface Product {
  readonly id: string
  readonly name: string
  readonly url: string
  readonly logo: string
  readonly color: string
  readonly tagline: Localized
  readonly description: Localized
  readonly status: ContentStatus
  readonly source: string
}

export const PRODUCTS: readonly Product[] = [
  {
    id: 'credit-cover',
    name: 'Credit Cover',
    url: 'https://seleris.ai/product/credit-cover',
    logo: 'media/products/credit-cover.webp',
    color: '#E84C7F',
    tagline: { id: 'Risiko & Proteksi Kredit Berbasis AI', en: 'AI-Powered Credit Risk & Protection' },
    description: {
      id: 'Sederhanakan proses asuransi jiwa kredit dan proteksi pinjaman dengan analisis risiko real-time dan otomatisasi kepatuhan.',
      en: 'Simplify credit life insurance and loan protection processes with real-time risk analysis and compliance automation.',
    },
    status: 'verified',
    source: 'seleris.ai/product/credit-cover',
  },
  {
    id: 'assure',
    name: 'Assure',
    url: 'https://seleris.ai/product/assure',
    logo: 'media/products/assure.webp',
    color: '#2AB857',
    tagline: { id: 'Underwriting Asuransi Jiwa Otomatis', en: 'Automated Life Insurance Underwriting' },
    description: {
      id: 'Percepat persetujuan polis jiwa dengan underwriting AI yang cerdas, akurat, dan dapat disesuaikan.',
      en: 'Accelerate life policy approvals with intelligent, accurate, and customizable AI underwriting.',
    },
    status: 'verified',
    source: 'seleris.ai/product/assure',
  },
  {
    id: 'shield',
    name: 'Shield',
    url: 'https://seleris.ai/product/shield',
    logo: 'media/products/shield.webp',
    color: '#2EC4B6',
    tagline: { id: 'Aplikasi Shield', en: 'Shield Application' },
    description: {
      id: 'Tingkatkan efisiensi dan akurasi operasional asuransi kesehatan dengan otomatisasi data medis berbasis AI.',
      en: 'Enhance efficiency and accuracy in health insurance operations with AI-driven medical data automation.',
    },
    status: 'verified',
    source: 'seleris.ai/product/shield',
  },
  {
    id: 'credit',
    name: 'Credit',
    url: 'https://seleris.ai/product/seleris-credit',
    logo: 'media/products/credit.webp',
    color: '#1485CB',
    tagline: {
      id: 'Inteligensi Underwriting Asuransi Jiwa Kredit Berbasis AI',
      en: 'AI-Powered Credit Life Underwriting Intelligence',
    },
    description: {
      id: 'Seleris Credit adalah platform underwriting asuransi jiwa kredit berbasis AI yang mengubah cara perusahaan asuransi dan lembaga keuangan menilai risiko mortalitas debitur.',
      en: 'Seleris Credit is an AI-driven credit life underwriting platform that transforms how insurers and financial institutions assess debtor mortality risk.',
    },
    status: 'verified',
    source: 'seleris.ai/about/innovation',
  },
  {
    id: 'selica',
    name: 'Selica',
    url: 'https://seleriscare.ai/',
    logo: 'media/products/care.webp',
    color: '#13B89C',
    tagline: { id: 'Pemantauan Kesehatan yang Lebih Cerdas untuk Semua', en: 'Smarter Health Monitoring for Everyone' },
    description: {
      id: 'Dari pemeriksaan pribadi sampai program kesehatan seluruh organisasi — wawasan kesehatan berbasis AI, pencegahan dini, dan kendali biaya dalam satu platform.',
      en: 'From personal check-ups to organization-wide wellness — AI-driven health insights, preventive care, and cost control in one platform.',
    },
    status: 'verified',
    source: 'seleriscare.ai',
  },
  {
    id: 'drive',
    name: 'Drive',
    url: 'https://selerisauto.ai',
    logo: 'media/products/drive.webp',
    color: '#7CC417',
    tagline: { id: 'Teknologi Asuransi Kendaraan Berbasis AI', en: 'AI-Powered Motor Insurance Technology' },
    description: {
      id: 'Pemeriksaan kendaraan dan penilaian kerusakan dengan AI, supaya urusan asuransi kendaraan lebih cepat, konsisten, dan transparan.',
      en: 'AI-powered vehicle inspection and intelligent damage assessment for faster, more consistent, and more transparent motor insurance.',
    },
    status: 'verified',
    source: 'selerisauto.ai',
  },
  {
    id: 'proper',
    name: 'Proper',
    url: 'https://lp-proper.seleris.ai',
    logo: 'media/products/proper.webp',
    color: '#26DCA2',
    tagline: { id: 'Prediksi Properti. Pahami Risiko.', en: 'Predict Property. Understand Risk.' },
    description: {
      id: 'Proper adalah platform asuransi properti berbasis AI yang membantu perusahaan asuransi memahami risiko properti.',
      en: 'Proper is an AI-powered property insurance platform that helps insurers understand property risk.',
    },
    status: 'verified',
    source: 'lp-proper.seleris.ai',
  },
  {
    id: 'selfit',
    name: 'Selfit+',
    url: 'https://lp-selfit.seleris.ai/',
    logo: 'media/products/selfit.webp',
    color: '#01A3E8',
    tagline: { id: 'Kenali Tubuhmu, Temukan Keseimbangan Hidup', en: 'Know Your Body, Discover a Balanced Life' },
    description: {
      id: 'Kenali indikator kesehatan tubuh dan temukan panduan wellness personal dengan SELFIT+, platform wellness berbantuan AI.',
      en: 'Get to know your body’s health indicators and discover personal wellness guidance with SELFIT+, an AI-assisted wellness platform.',
    },
    status: 'verified',
    source: 'lp-selfit.seleris.ai',
  },
  {
    id: 'selora',
    name: 'Selora',
    url: 'https://lp-selora.seleris.ai/',
    logo: 'media/products/selora.webp',
    color: '#087BC1',
    tagline: { id: 'Analisis Wajah dan Kulit Berbasis AI', en: 'AI-Powered Face and Skin Analysis' },
    description: {
      id: 'SELORA adalah platform analisis wajah dan kulit berbasis teknologi AI yang menyajikan informasi karakteristik visual kulit secara lebih terstruktur untuk mendukung evaluasi profesional.',
      en: 'SELORA is an AI-powered face and skin analysis platform that presents visual skin characteristics in a more structured way to support professional evaluation.',
    },
    status: 'verified',
    source: 'lp-selora.seleris.ai',
  },
]

export function productById(id: string): Product | undefined {
  return PRODUCTS.find((product) => product.id === id)
}
