import type { ContentStatus, Localized, SourceNote } from './types'

const ABOUT_PAGE: SourceNote = { label: 'seleris.ai — About Company', url: 'https://seleris.ai/about/company' }

export interface Fact<T> {
  readonly value: T
  readonly status: ContentStatus
  readonly source?: SourceNote
}

export const COMPANY = {
  legalName: 'PT Seleris Meditekno Internasional',
  brand: 'Seleris',
  brandLine: 'Risk Reimagined',
  foundedYear: { value: 2019, status: 'verified', source: ABOUT_PAGE } satisfies Fact<number>,
  founding: {
    value: {
      id: 'Didirikan pada 2019 oleh para wirausahawan dan teknolog berpengalaman, Seleris dibangun atas keyakinan bahwa setiap orang berhak mendapatkan proteksi yang terjangkau dan inklusif.',
      en: 'Founded in 2019 by experienced entrepreneurs and technologists, Seleris is built on the belief that everyone deserves access to affordable and inclusive protection.',
    },
    status: 'verified',
    source: ABOUT_PAGE,
  } satisfies Fact<Localized>,
  description: {
    value: {
      id: 'Seleris adalah perusahaan teknologi yang mengembangkan aplikasi berbasis video wajah untuk membantu perusahaan menilai individu secara lebih cepat dan akurat tanpa perlu wawancara tatap muka.',
      en: 'Seleris is a technology company that develops facial video-based applications to help businesses assess individuals more quickly and accurately without the need for face-to-face interviews.',
    },
    status: 'verified',
    source: ABOUT_PAGE,
  } satisfies Fact<Localized>,
  vision: {
    value: {
      id: 'Visi Seleris adalah membangun dunia di mana setiap orang dapat mengakses solusi yang terjangkau, andal, dan inovatif; mendorong kesetaraan, memberdayakan masyarakat, dan menciptakan peluang bagi masa depan yang aman, berkelanjutan, dan sejahtera untuk semua.',
      en: "Seleris's vision is to build a world where everyone can access affordable, reliable, and innovative solutions, fostering equality, empowering communities, and creating opportunities for a secure, sustainable, and prosperous future for all.",
    },
    status: 'verified',
    source: ABOUT_PAGE,
  } satisfies Fact<Localized>,
  mission: {
    value: {
      id: 'Misi Seleris adalah menciptakan solusi inovatif yang meningkatkan efisiensi, akurasi, dan aksesibilitas; memberdayakan individu dan organisasi untuk bertumbuh, mengambil keputusan yang tepat, dan membangun masa depan yang aman serta berkelanjutan bagi semua.',
      en: "Seleris's mission is to create innovative solutions that improve efficiency, accuracy, and accessibility, empowering individuals and organizations to achieve growth, make informed decisions, and build a secure, sustainable future for everyone.",
    },
    status: 'verified',
    source: ABOUT_PAGE,
  } satisfies Fact<Localized>,
} as const

export const FOUNDER = {
  name: 'Rinaldi Anwar Buyung',
  role: 'Insurtech Innovator & AI Architect',
  status: 'verified' as ContentStatus,
  source: ABOUT_PAGE,
  portrait: null as string | null,
  bio: [
    {
      id: 'Rinaldi Anwar Buyung bukan sekadar aktuaris; ia adalah wirausahawan teknologi yang secara aktif merancang masa depan industri asuransi. Ia adalah Founder Seleris, platform SaaS mutakhir yang memanfaatkan kekuatan kecerdasan buatan untuk merevolusi proses underwriting.',
      en: "Rinaldi Anwar Buyung isn't just an actuary; he's a tech entrepreneur actively architecting the future of insurance. He is the Founder of Seleris, a cutting-edge SaaS platform that leverages the power of Artificial Intelligence to revolutionize the underwriting process.",
    },
    {
      id: 'Seleris adalah penerapan langsung dari kerja akademiknya yang mendalam sebagai peneliti Doktoral di bidang AI dan Data Science. Visinya ditopang portofolio riset yang produktif, termasuk puluhan jurnal ilmiah tentang teknologi AI.',
      en: 'Seleris is the direct application of his deep academic work as a Doctoral researcher in AI and Data Science. His vision is backed by a prolific research portfolio, including dozens of scientific journals on AI technology.',
    },
    {
      id: 'Dengan pengalaman 30 tahun di industri, Rinaldi memiliki perpaduan langka antara penguasaan teknis mendalam di bidang matematika, statistika, ilmu aktuaria, underwriting, dan manajemen risiko.',
      en: 'With 30 years of industry experience, Rinaldi possesses a rare blend of deep technical mastery in mathematics, statistics, actuarial science, underwriting, and risk management.',
    },
  ] satisfies Localized[],
} as const

export const ORIGIN_STORY = {
  initialMotivation: {
    value: {
      id: '[PLACEHOLDER] Motivasi awal pendirian Seleris — menunggu narasi dari pemilik.',
      en: '[PLACEHOLDER] The original motivation behind Seleris — awaiting the owner’s narrative.',
    },
    status: 'placeholder',
  } satisfies Fact<Localized>,
  earlyHistory: [
    {
      value: {
        id: '[PLACEHOLDER] Kisah tahun-tahun pertama (2019–2021) — menunggu data dari pemilik.',
        en: '[PLACEHOLDER] The story of the early years (2019–2021) — awaiting data from the owner.',
      },
      status: 'placeholder',
    },
  ] satisfies Fact<Localized>[],
} as const
