import { COMPANY, FOUNDER, ORIGIN_STORY } from './history'
import type { ContentStatus, Localized, SourceNote } from './types'

export interface SpotNote {
  readonly text: Localized
  readonly status: ContentStatus
}

export interface SpotCopy {
  readonly eyebrow?: Localized
  readonly title: Localized
  readonly body?: Localized
  readonly paragraphs?: readonly Localized[]
  readonly notes?: readonly SpotNote[]
  readonly source?: SourceNote
  readonly status?: ContentStatus
  readonly panel?:
    | 'milestones'
    | 'certificates'
    | 'products'
    | 'people'
    | 'moments'
    | 'finale'
    | 'technology'
    | 'partners'
    | 'clients'
    | 'roadmap'
    | 'elevator'
    | 'seat'
}

const ABOUT: SourceNote = { label: 'seleris.ai — About Company', url: 'https://seleris.ai/about/company' }

const ART_NOTE: Localized = {
  id: 'Instalasi di ruangan ini adalah karya artistik tentang kecerdasan buatan, bukan gambaran teknologi internal Seleris.',
  en: 'The installation in this room is an artwork about artificial intelligence, not a depiction of Seleris’ internal technology.',
}

export const SPOT_COPY: Readonly<Record<string, SpotCopy>> = {
  'beginning-entry': {
    title: { id: 'Awal Cerita', en: 'The Beginning' },
    body: {
      id: 'Cerita tentang dari mana Seleris berasal: sosok pendirinya, tahun berdirinya, dan visi yang jadi pegangan.',
      en: 'An archive of where Seleris came from: its founder, its founding year, and the vision it stands on.',
    },
  },
  'beginning-founder': {
    eyebrow: { id: 'Pendiri', en: 'The Founder' },
    title: { id: FOUNDER.name, en: FOUNDER.name },
    body: { id: FOUNDER.role, en: FOUNDER.role },
    paragraphs: FOUNDER.bio,
    source: ABOUT,
    status: 'verified',
  },
  'beginning-founded': {
    eyebrow: { id: 'Tahun berdiri', en: 'Founded' },
    title: { id: '2019', en: '2019' },
    paragraphs: [COMPANY.founding.value],
    notes: [
      { text: ORIGIN_STORY.initialMotivation.value, status: 'placeholder' },
      ...ORIGIN_STORY.earlyHistory.map((item) => ({ text: item.value, status: 'placeholder' as const })),
    ],
    source: ABOUT,
    status: 'verified',
  },
  'beginning-vision': {
    eyebrow: { id: 'Visi & Misi', en: 'Vision & Mission' },
    title: { id: 'Yang Kami Pegang', en: 'What Seleris Stands On' },
    paragraphs: [COMPANY.vision.value, COMPANY.mission.value],
    source: ABOUT,
    status: 'verified',
  },
  'innovation-entry': {
    title: { id: 'Dapur Inovasi', en: 'The Innovation' },
    body: {
      id: 'Bagaimana Seleris memakai AI dan machine learning untuk menilai risiko secara lebih cepat dan akurat.',
      en: 'How Seleris applies AI and machine learning to assess risk faster and more accurately.',
    },
    notes: [{ text: ART_NOTE, status: 'verified' }],
  },
  'innovation-installation': {
    eyebrow: { id: 'Instalasi', en: 'Installation' },
    title: { id: 'Lapis demi Lapis', en: 'Layers of Intelligence' },
    body: ART_NOTE,
  },
  'innovation-research': {
    eyebrow: { id: 'Teknologi', en: 'Technology' },
    title: { id: 'Penilaian lewat Video Wajah', en: 'Facial Video-Based Assessment' },
    paragraphs: [
      COMPANY.description.value,
      {
        id: 'Model AI dan machine learning Seleris dilatih dengan dataset besar berisi video wajah dan data perilaku, sehingga mampu menilai risiko dengan akurasi tinggi bahkan untuk individu dengan catatan medis atau riwayat yang terbatas.',
        en: 'Seleris’ AI and machine learning models are trained on large datasets of facial video and behavioral data, enabling high-accuracy risk assessments even for individuals with limited medical or historical records.',
      },
    ],
    source: ABOUT,
    status: 'verified',
  },
  'innovation-industry': {
    eyebrow: { id: 'Industri', en: 'Industries' },
    title: { id: 'Asuransi & Kesehatan', en: 'Insurance & Healthcare' },
    paragraphs: [
      {
        id: 'Seleris mengembangkan solusi cerdas dan efektif untuk tantangan industri asuransi dan underwriting.',
        en: 'Seleris develops smart, effective solutions for insurance and underwriting industry challenges.',
      },
      {
        id: 'Seleris membayangkan asuransi jiwa dan kesehatan yang terjangkau dan dapat diakses semua orang.',
        en: 'Seleris envisions accessible, affordable life and medical insurance for everyone.',
      },
      {
        id: 'Perusahaan dapat mengintegrasikan Seleris lewat API yang fleksibel, sementara pengguna dapat menyelesaikan seluruh proses penilaian secara online dalam hitungan menit.',
        en: 'Businesses can integrate Seleris through a flexible API, while users can complete the assessment process entirely online within minutes.',
      },
    ],
    notes: [
      {
        text: {
          id: '[PLACEHOLDER] Tonggak pengembangan teknologi (tahun dan pencapaian) — menunggu data dari pemilik.',
          en: '[PLACEHOLDER] Technology development milestones (years and achievements) — awaiting data from the owner.',
        },
        status: 'placeholder',
      },
    ],
    source: ABOUT,
    status: 'verified',
  },
  'innovation-technology': {
    eyebrow: { id: 'Teknologi Seleris', en: 'Seleris technology' },
    title: { id: 'Dari Video Wajah ke Prediksi Risiko', en: 'From Facial Video to Risk Prediction' },
    body: {
      id: 'Tiga teknologi Seleris bekerja berurutan: Chromatic Imaging merekam sinyal dari video wajah, Deep Vitals mengolahnya menjadi tanda vital, lalu Deep Risk memprediksi risikonya.',
      en: 'Three Seleris technologies work in sequence: Chromatic Imaging captures signals from facial video, Deep Vitals turns them into vital signs, and Deep Risk predicts the risk.',
    },
    panel: 'technology',
    source: { label: 'seleris.ai — Technology', url: 'https://seleris.ai/seleris-chromatic-imaging' },
    status: 'verified',
  },
  'milestones-wall': {
    eyebrow: { id: 'Dinding perjalanan', en: 'Milestone wall' },
    title: { id: 'Momen Penting', en: 'The Milestones' },
    body: {
      id: 'Pilih tahun di dinding untuk melihat ceritanya. Data yang belum terverifikasi diberi tanda.',
      en: 'Select a year on the wall to see its documentation. Unverified data is clearly marked.',
    },
    panel: 'milestones',
  },
  'milestones-certificates-left': {
    eyebrow: { id: 'Sertifikasi & penghargaan', en: 'Certifications & awards' },
    title: { id: 'Standar yang Kami Jaga', en: 'Standards Upheld' },
    panel: 'certificates',
  },
  'milestones-certificates-right': {
    eyebrow: { id: 'Sertifikasi & penghargaan', en: 'Certifications & awards' },
    title: { id: 'Standar yang Kami Jaga', en: 'Standards Upheld' },
    panel: 'certificates',
  },
  'ecosystem-entry': {
    title: { id: 'Keluarga Produk', en: 'Our Ecosystem' },
    body: {
      id: 'Sembilan produk Seleris dalam satu ekosistem. Pilih salah satu untuk melihat detailnya.',
      en: 'Nine Seleris products in one ecosystem. Select a product installation to see its details.',
    },
    panel: 'products',
  },
  'ecosystem-products': {
    eyebrow: { id: 'Produk', en: 'Products' },
    title: { id: 'Keluarga Produk', en: 'Our Ecosystem' },
    panel: 'products',
  },
  'ecosystem-partners': {
    eyebrow: { id: 'Jaringan', en: 'Network' },
    title: { id: 'Mitra Seleris', en: 'Seleris Partners' },
    body: {
      id: 'Logo mitra seperti yang ditampilkan di situs resmi Seleris.',
      en: 'Partner logos as shown on the official Seleris website.',
    },
    panel: 'partners',
    status: 'verified',
  },
  'ecosystem-clients': {
    eyebrow: { id: 'Jaringan', en: 'Network' },
    title: { id: 'Klien Seleris', en: 'Seleris Clients' },
    body: {
      id: 'Logo klien seperti yang ditampilkan di situs resmi Seleris.',
      en: 'Client logos as shown on the official Seleris website.',
    },
    panel: 'clients',
    status: 'verified',
  },
  'people-entry': {
    title: { id: 'Kenalan dengan Tim', en: 'The People' },
    body: {
      id: 'Orang-orang di balik perjalanan Seleris. Foto dan jabatan diambil dari halaman Tim di seleris.ai.',
      en: 'The people behind the Seleris journey. Photos and titles come from the Team page on seleris.ai.',
    },
  },
  'people-leaders-left': {
    eyebrow: { id: 'Tim', en: 'Team' },
    title: { id: 'Tim Seleris', en: 'The Seleris Team' },
    panel: 'people',
  },
  'people-leaders-right': {
    eyebrow: { id: 'Tim', en: 'Team' },
    title: { id: 'Tim Seleris', en: 'The Seleris Team' },
    panel: 'people',
  },
  'people-moments': {
    eyebrow: { id: 'Momen', en: 'Moments' },
    title: { id: 'Momen Kebersamaan', en: 'Togetherness & Collaboration' },
    panel: 'moments',
  },
  'future-entry': {
    title: { id: 'Langkah Berikutnya', en: 'The Future' },
    body: {
      id: 'Ruang terakhir perjalanan, menghadap langsung ke cakrawala.',
      en: 'The final room of the journey, open toward the horizon.',
    },
  },
  'future-vision': {
    eyebrow: { id: 'Visi', en: 'Vision' },
    title: { id: 'Ke Mana Seleris Melangkah', en: 'Where Seleris Is Heading' },
    paragraphs: [COMPANY.vision.value],
    notes: [
      {
        text: {
          id: 'Peta jalan yang dipublikasikan: Seleris Enterprise Suite (2027) dan Seleris Intelligence Hub (2028). Ini rencana, bukan pencapaian.',
          en: 'Published roadmap: Seleris Enterprise Suite (2027) and Seleris Intelligence Hub (2028). These are plans, not achievements.',
        },
        status: 'roadmap',
      },
    ],
    source: ABOUT,
    status: 'verified',
  },
  'future-roadmap': {
    eyebrow: { id: 'Inovasi · Roadmap', en: 'Innovation · Roadmap' },
    title: { id: 'Roadmap Seleris Meditekno Internasional', en: 'Roadmap Seleris Meditekno Internasional' },
    body: {
      id: 'Rencana pengembangan yang dipublikasikan di halaman Innovation seleris.ai. Ini rencana, bukan pencapaian. Pilih kartu untuk melihat detailnya.',
      en: 'Development plans published on the seleris.ai Innovation page. These are plans, not achievements. Select a card to see its details.',
    },
    panel: 'roadmap',
    source: { label: 'seleris.ai — About · Innovation', url: 'https://seleris.ai/about/innovation' },
    status: 'roadmap',
  },
  'future-finale': {
    title: { id: 'The Seleris Experience', en: 'The Seleris Experience' },
    panel: 'finale',
  },
}
