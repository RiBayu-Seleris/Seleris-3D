import type { Localized } from './types'

export const ASSISTANT_COPY = {
  name: { id: 'Asisten Seleris', en: 'Seleris Assistant' },
  role: { id: 'Asisten virtual · menjawab dari isi gedung ini', en: 'Virtual assistant · answers from this building' },
  greeting: { id: 'Halo! Ada yang bisa saya bantu?', en: 'Hi there! How can I help?' },
  greetingSeated: { id: 'Halo, lagi santai ya? Ada yang bisa saya bantu?', en: 'Hi, taking a break? Anything I can help with?' },
  galleries: { id: 'Antar saya ke galeri', en: 'Take me to a gallery' },
  about: { id: 'Ceritakan tentang Seleris', en: 'Tell me about Seleris' },
  products: { id: 'Produk apa saja yang ada?', en: 'What products are there?' },
  tour: { id: 'Mulai tur terpandu', en: 'Start the guided tour' },
  controls: { id: 'Bagaimana cara bergerak di sini?', en: 'How do I move around?' },
  demo: { id: 'Jadwalkan demo', en: 'Book a demo' },
  dismiss: { id: 'Tidak, terima kasih', en: 'No, thank you' },
  back: { id: 'Kembali', en: 'Back' },
  pickGallery: { id: 'Mau ke galeri yang mana? Saya antar sekarang.', en: 'Which gallery would you like to see? I will take you there.' },
  productIntro: { id: 'Seleris punya sembilan produk dalam satu ekosistem:', en: 'Seleris has nine products in one ecosystem:' },
  seeProducts: { id: 'Lihat di Keluarga Produk', en: 'See them in Our Ecosystem' },
  seeBeginning: { id: 'Antar saya ke Awal Cerita', en: 'Take me to The Beginning' },
  callAssistant: { id: 'Panggil asisten', en: 'Call the assistant' },
} satisfies Record<string, Localized>

export const DEMO_URL = 'https://seleris.ai/book-a-demo'
