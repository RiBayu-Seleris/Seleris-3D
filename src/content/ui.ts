import { IS_HQ } from '../lib/variant'
import type { Localized } from './types'

export const MAIN_SITE_URL = 'https://seleris.ai'

export const UI = {
  museumTitle: { id: 'The Seleris Experience', en: 'The Seleris Experience' },
  tagline: {
    id: 'Perjalanan melintasi kecerdasan, inovasi, dan masa depan.',
    en: 'A Journey Through Intelligence, Innovation, and the Future.',
  },
  introBody: {
    id: 'Masuki museum virtual Seleris dan jelajahi perjalanan perusahaan, galeri demi galeri, dari awal mula hingga visi masa depan.',
    en: 'Step inside the Seleris virtual museum and explore the company’s journey, gallery by gallery, from its beginnings to its vision of the future.',
  },
  enter: { id: 'Masuki Pengalaman', en: 'Enter the Experience' },
  enterAgain: { id: 'Masuki Lagi', en: 'Enter Again' },
  skipIntro: { id: 'Lewati intro', en: 'Skip intro' },
  skipTransition: { id: 'Lewati transisi', en: 'Skip transition' },
  backToMain: { id: 'Kembali ke seleris.ai', en: 'Back to seleris.ai' },
  returnToMain: { id: 'Kembali ke Situs Utama', en: 'Return to Main Website' },
  exploreSeleris: { id: 'Jelajahi Seleris', en: 'Explore Seleris' },
  exit: { id: 'Keluar', en: 'Exit' },
  exitExperience: { id: 'Keluar dari museum', en: 'Exit Experience' },
  outsideTitle: { id: 'Terima kasih telah berkunjung', en: 'Thank you for visiting' },
  outsideBody: {
    id: 'Anda bisa masuk lagi kapan saja, atau lanjut menjelajahi Seleris di situs utama.',
    en: 'You can step back inside at any time, or continue exploring Seleris on the main website.',
  },
  continue: { id: 'Lanjut', en: 'Continue' },
  back: { id: 'Kembali', en: 'Back' },
  map: { id: 'Peta', en: 'Map' },
  museumMap: IS_HQ ? { id: 'Peta Gedung', en: 'Building Map' } : { id: 'Peta Museum', en: 'Museum Map' },
  timeline: { id: 'Linimasa', en: 'Timeline' },
  journeyTimeline: { id: 'Linimasa Perjalanan', en: 'Journey Timeline' },
  atrium: IS_HQ ? { id: 'Seleris HQ', en: 'Seleris HQ' } : { id: 'Atrium', en: 'Atrium' },
  returnToAtrium: IS_HQ ? { id: 'Kembali ke lobi', en: 'Back to the Lobby' } : { id: 'Kembali ke atrium', en: 'Return to Atrium' },
  guided: { id: 'Terpandu', en: 'Guided' },
  free: { id: 'Bebas', en: 'Free' },
  guidedJourney: { id: 'Ikuti Perjalanan', en: 'Guided Journey' },
  freeExploration: { id: 'Jelajah Bebas', en: 'Free Exploration' },
  welcomeTitle: { id: 'Selamat datang di The Seleris Experience', en: 'Welcome to The Seleris Experience' },
  welcomeBody: IS_HQ
    ? {
        id: 'Enam galeri ada di lantai 2 dan 3 gedung ini. Ikuti rute terpandu, atau jelajahi sendiri dan naik lewat lift kaca.',
        en: 'Six galleries fill levels 2 and 3 of this building. Follow the guided route, or explore on your own and take the glass elevator.',
      }
    : {
        id: 'Enam galeri mengelilingi atrium ini. Ikuti rute terpandu, atau pilih sendiri galeri yang ingin Anda kunjungi.',
        en: 'Six galleries surround this atrium. Follow the guided route, or choose the gallery you want to visit.',
      },
  elevator: { id: 'Lift kaca', en: 'Glass elevator' },
  sit: { id: 'Duduk', en: 'Sit' },
  standUp: { id: 'Berdiri', en: 'Stand up' },
  sofa: { id: 'Sofa lobi', en: 'Lobby sofa' },
  talk: { id: 'Bicara', en: 'Talk' },
  chooseFloor: { id: 'Pilih lantai', en: 'Choose a floor' },
  youAreHere: { id: 'Anda di sini', en: 'You are here' },
  freeHint: {
    id: 'Berjalan dengan W A S D. Lihat sekeliling dengan tombol panah, usap dua jari di touchpad, atau seret. Klik pintu galeri atau buka peta untuk berpindah cepat.',
    en: 'Walk with W A S D. Look around with the arrow keys, a two-finger swipe on the touchpad, or by dragging. Click a gallery door or open the map to jump there.',
  },
  touchHint: {
    id: 'Gunakan tuas untuk berjalan, tarik melewati lingkaran untuk berlari, seret layar untuk melihat sekeliling.',
    en: 'Use the stick to walk, pull it past the ring to run, and drag the screen to look around.',
  },
  walkKeys: { id: 'Maju / mundur', en: 'Forward / back' },
  viewKey: { id: 'Sudut pandang', en: 'Camera view' },
  presenceOnline: { id: 'Daring', en: 'Online' },
  presenceOthers: { id: 'pengunjung lain', en: 'other visitors' },
  presenceConnecting: { id: 'Menghubungkan…', en: 'Connecting…' },
  phaseDay: { id: 'Siang', en: 'Day' },
  phaseSunrise: { id: 'Matahari terbit', en: 'Sunrise' },
  phaseSunset: { id: 'Matahari terbenam', en: 'Sunset' },
  phaseTwilight: { id: 'Senja', en: 'Twilight' },
  phaseNight: { id: 'Malam', en: 'Night' },
  strafeKeys: { id: 'Geser kiri / kanan', en: 'Step left / right' },
  turnKeys: { id: 'Lihat sekeliling', en: 'Look around' },
  swipeKey: { id: 'Usap 2 jari', en: '2-finger swipe' },
  runKey: { id: 'Lari', en: 'Run' },
  lookKey: { id: 'Melihat', en: 'Look' },
  drag: { id: 'Seret', en: 'Drag' },
  joystick: { id: 'Tuas gerak', en: 'Movement stick' },
  view: { id: 'Lihat', en: 'View' },
  enterGallery: { id: 'Masuk', en: 'Enter' },
  open: { id: 'Buka', en: 'Open' },
  nearby: { id: 'Di dekat Anda', en: 'Near you' },
  hidePanel: { id: 'Sembunyikan panel', en: 'Hide panel' },
  walkingLabel: { id: 'Jelajah bebas', en: 'Free exploration' },
  viewFirst: { id: 'Pandangan orang pertama', en: 'First-person view' },
  viewThird: { id: 'Pandangan orang ketiga', en: 'Third-person view' },
  galleriesVisited: { id: 'galeri dikunjungi', en: 'galleries visited' },
  gallery: { id: 'Galeri', en: 'Gallery' },
  inPreparation: { id: 'Sedang disiapkan', en: 'In preparation' },
  inPreparationBody: {
    id: 'Ruang galeri ini sedang dibangun. Untuk sementara, pintunya masih tertutup.',
    en: 'This gallery room is still being built. Its doors stay closed for now.',
  },
  current: { id: 'Posisi Anda', en: 'You are here' },
  visited: { id: 'Sudah dikunjungi', en: 'Visited' },
  available: { id: 'Tersedia', en: 'Available' },
  mainAtrium: IS_HQ ? { id: 'Lobi utama', en: 'Main lobby' } : { id: 'Atrium utama', en: 'Main atrium' },
  exitLabel: { id: 'Pintu keluar', en: 'Exit' },
  entranceLabel: { id: 'Pintu masuk', en: 'Entrance' },
  close: { id: 'Tutup', en: 'Close' },
  clickToGo: { id: 'Klik untuk menuju', en: 'Click to go' },
  clickToOpen: { id: 'Klik untuk membuka', en: 'Click to open' },
  loadingEngine: { id: 'Memuat mesin 3D', en: 'Loading the 3D engine' },
  loadingTypography: { id: 'Menyiapkan tipografi', en: 'Preparing typography' },
  loadingArchitecture: { id: 'Membangun arsitektur', en: 'Building the architecture' },
  loadingMaterials: { id: 'Menyiapkan material', en: 'Preparing materials' },
  loadingLighting: { id: 'Menata cahaya', en: 'Setting the light' },
  loadingFailed: { id: 'Museum 3D gagal dimuat.', en: 'The 3D museum failed to load.' },
  contextLost: {
    id: 'Tampilan 3D terhenti karena kartu grafis perangkat sedang sibuk.',
    en: 'The 3D view stopped because the device graphics were interrupted.',
  },
  reload: { id: 'Muat ulang', en: 'Reload' },
  openLightVersion: { id: 'Buka versi ringan', en: 'Open the lightweight version' },
  statusVerified: { id: 'Terverifikasi', en: 'Verified' },
  statusNeedsConfirmation: { id: 'Perlu konfirmasi', en: 'Needs confirmation' },
  statusPlaceholder: { id: 'Placeholder', en: 'Placeholder' },
  statusRoadmap: { id: 'Peta jalan', en: 'Roadmap' },
  undated: { id: 'Belum bertanggal', en: 'Undated' },
  source: { id: 'Sumber', en: 'Source' },
  reference: { id: 'Nomor', en: 'Reference' },
  timelineIntro: {
    id: 'Data diambil dari situs resmi Seleris. Yang belum terverifikasi atau masih kosong ditandai jelas.',
    en: 'Data comes from the official Seleris website. Anything unverified or still missing is clearly marked.',
  },
  fallbackTitle: { id: 'Versi ringan', en: 'Lightweight version' },
  fallbackBody: {
    id: 'Perangkat atau browser ini belum mendukung tampilan 3D. Berikut isi museum dalam bentuk ringkas.',
    en: 'This device or browser cannot show the 3D view. Here is the museum content in a compact form.',
  },
  founded: { id: 'Didirikan', en: 'Founded' },
  vision: { id: 'Visi', en: 'Vision' },
  mission: { id: 'Misi', en: 'Mission' },
  language: { id: 'Bahasa', en: 'Language' },
  dragHint: { id: 'Seret untuk melihat sekeliling', en: 'Drag to look around' },
} satisfies Record<string, Localized>

export type UiKey = keyof typeof UI

export const STATION_COPY = {
  arrival: {
    title: { id: 'Atrium Utama', en: 'Central Atrium' },
    body: {
      id: 'Titik temu seluruh galeri. Dari sini, setiap ruang museum dapat dicapai.',
      en: 'The meeting point of every gallery. Every room of the museum can be reached from here.',
    },
  },
  welcome: {
    title: { id: 'Dinding Sambutan', en: 'Welcome Wall' },
    body: {
      id: 'PT Seleris Meditekno Internasional didirikan pada 2019. Museum ini merangkum perjalanannya dalam enam galeri.',
      en: 'PT Seleris Meditekno Internasional was founded in 2019. This museum traces its journey across six galleries.',
    },
  },
  canopy: {
    title: { id: 'Kanopi Neural', en: 'The Neural Canopy' },
    body: {
      id: 'Instalasi pusat museum: ratusan simpul yang bergerak perlahan dan saling terhubung. Ini karya artistik tentang kecerdasan dan konektivitas, bukan gambaran teknologi internal Seleris.',
      en: 'The museum’s central installation: hundreds of slowly moving, interconnected nodes. It is an artwork about intelligence and connectivity, not a depiction of Seleris’ internal technology.',
    },
  },
  timeline: {
    title: { id: 'Linimasa Perjalanan', en: 'Journey Timeline' },
    body: {
      id: 'Tahun-tahun penting Seleris. Buka linimasa untuk melihat detail dan status verifikasinya.',
      en: 'Key years in the Seleris story. Open the timeline to see the details and their verification status.',
    },
  },
  map: {
    title: { id: 'Peta Museum', en: 'Museum Map' },
    body: {
      id: 'Enam galeri mengelilingi atrium. Buka peta untuk memilih tujuan.',
      en: 'Six galleries surround the atrium. Open the map to choose where to go.',
    },
  },
  exterior: {
    title: { id: 'The Seleris Experience', en: 'The Seleris Experience' },
    body: { id: '', en: '' },
  },
  entrance: {
    title: { id: 'Aula Masuk', en: 'Entrance Hall' },
    body: { id: '', en: '' },
  },
  seat: {
    title: { id: 'Duduk Sejenak', en: 'Take a Seat' },
    body: {
      id: 'Santai dulu sambil menikmati suasana lobi. Lihat sekeliling dengan menyeret atau tombol panah.',
      en: 'Relax for a moment and take in the lobby. Look around by dragging or with the arrow keys.',
    },
  },
  floor1: {
    title: { id: 'Lantai 1 · Lobi', en: 'Level 1 · Lobby' },
    body: {
      id: 'Lobi utama dengan dinding SMI AI Solution dan Kanopi Neural.',
      en: 'The main lobby with the SMI AI Solution wall and the Neural Canopy.',
    },
  },
  floor2: {
    title: { id: 'Lantai 2 · Galeri 01–03', en: 'Level 2 · Galleries 01–03' },
    body: {
      id: 'Awal Cerita, Dapur Inovasi, dan Momen Penting.',
      en: 'The Beginning, The Innovation, and The Milestones.',
    },
  },
  floor3: {
    title: { id: 'Lantai 3 · Galeri 04–06', en: 'Level 3 · Galleries 04–06' },
    body: {
      id: 'Keluarga Produk, Kenalan dengan Tim, dan Langkah Berikutnya.',
      en: 'Our Ecosystem, The People, and The Future.',
    },
  },
} satisfies Record<string, { title: Localized; body: Localized }>

export const HQ_STATION_COPY: Partial<Record<keyof typeof STATION_COPY, { title: Localized; body: Localized }>> = {
  arrival: {
    title: { id: 'Lobi Seleris HQ', en: 'Seleris HQ Lobby' },
    body: {
      id: 'Atrium tiga lantai di jantung gedung. Galeri ada di lantai 2 dan 3; naik lewat lift kaca di sisi kanan belakang lobi.',
      en: 'A three-storey atrium at the heart of the building. The galleries are on levels 2 and 3; take the glass elevator at the back right of the lobby.',
    },
  },
  map: {
    title: { id: 'Peta Gedung', en: 'Building Map' },
    body: {
      id: 'Tiga lantai, enam galeri. Buka peta untuk memilih tujuan.',
      en: 'Three levels, six galleries. Open the map to choose where to go.',
    },
  },
  welcome: {
    title: { id: 'Dinding SMI AI Solution', en: 'The SMI AI Solution Wall' },
    body: {
      id: 'Dinding penanda lobi, mengikuti papan nama SMI AI Solution di kantor PT Seleris Meditekno Internasional.',
      en: 'The lobby’s signature wall, modeled on the SMI AI Solution sign at the PT Seleris Meditekno Internasional office.',
    },
  },
}
