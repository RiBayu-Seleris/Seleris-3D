import type { Localized } from './types'

export interface RoadmapPoint {
  readonly title: Localized
  readonly description: Localized
}

export interface RoadmapItem {
  readonly key: string
  readonly year: number
  readonly quarter: number | null
  readonly title: Localized
  readonly subtitle: Localized
  readonly description: Localized
  readonly points: readonly RoadmapPoint[]
}

export const ROADMAP_SOURCE = { label: 'seleris.ai — About · Innovation', url: 'https://seleris.ai/about/innovation' }

export const ROADMAP_PAGE = { title: { id: "Inovasi", en: "Innovation" }, subtitle: { id: "Roadmap Seleris Meditekno Internasional", en: "Roadmap Seleris Meditekno Internasional" } } as const

export const ROADMAP: readonly RoadmapItem[] = [
  {
    key: 'auto-claim',
    year: 2025,
    quarter: 3,
    title: { id: "Seleris Auto Claim", en: "Seleris Auto Claim" },
    subtitle: { id: "Revolusi Klaim Otomatis", en: "Automated Claims Revolution" },
    description: { id: "Seleris AutoClaim adalah platform mobile berbasis AI yang dirancang untuk mengotomatiskan dan menyederhanakan proses klaim asuransi kendaraan, memungkinkan pengguna menilai kerusakan kendaraan langsung dari smartphone, menerima estimasi biaya perbaikan secara real-time, dan mendapatkan persetujuan klaim lebih cepat dari sebelumnya.", en: "Seleris AutoClaim is a revolutionary AI-powered mobile platform designed to automate and streamline the auto insurance claims process, enabling users to assess vehicle damage directly from their smartphones, receive real-time repair cost estimates, and get claims approved faster than ever." },
    points: [
      { title: { id: "Penilaian Kerusakan Instan lewat Smartphone", en: "Instant Smartphone & Based Damage Assessment" }, description: { id: "Nasabah mengunggah foto kendaraan yang rusak, lalu AI langsung mendeteksi kerusakan dan mengestimasi biaya perbaikan, sehingga inspeksi manual dapat ditekan.", en: "Customers upload a photo of their damaged vehicle, and the AI instantly detects the damage and estimates repair costs, minimizing manual inspections." } },
      { title: { id: "Pemrosesan dan Persetujuan Klaim Otomatis", en: "Automated Claims Processing & Approvals" }, description: { id: "Klaim sederhana disetujui otomatis, mempercepat proses, memangkas biaya, dan menghadirkan pengalaman yang lebih mulus dari kejadian hingga penyelesaian.", en: "Simple claims are auto approved, speeding up processing, cutting costs, and ensuring a smoother experience from accident to resolution." } },
      { title: { id: "Deteksi Fraud dan Integrasi Sistem", en: "Fraud Detection & System Integration" }, description: { id: "Aplikasi menandai ketidaksesuaian klaim atau potensi fraud dan terintegrasi dengan sistem asuransi yang sudah berjalan untuk alur kerja yang mulus.", en: "The app flags claim inconsistencies or potential fraud and integrates with existing insurance systems for a seamless workflow." } },
    ],
  },
  {
    key: 'liexpose',
    year: 2025,
    quarter: 4,
    title: { id: "Seleris LieXpose", en: "Seleris LieXpose" },
    subtitle: { id: "Deteksi Kebenaran lewat Suara", en: "Voice Truth Detection" },
    description: { id: "Seleris LieXpose adalah platform analisis suara berbasis AI yang dirancang untuk mendeteksi kebohongan secara real-time dengan memanfaatkan teknologi pengenalan suara mutakhir dan algoritma perilaku untuk menilai kejujuran melalui percakapan alami, baik saat panggilan telepon, wawancara, maupun interaksi dengan pelanggan.", en: "Seleris LieXpose is an advanced AI-powered voice analysis platform designed to detect deception in real time by leveraging cutting-edge speech recognition and behavioral algorithms to assess truthfulness through natural conversations whether during calls, interviews, or customer interactions." },
    points: [
      { title: { id: "Deteksi Kebohongan Real-Time Berbasis Suara", en: "Real Time Voice Based Deception Detection" }, description: { id: "Seleris LieXpose menganalisis pola vokal secara langsung untuk mendeteksi ketidakjujuran, memungkinkan penilaian risiko instan di bidang asuransi, rekrutmen, dan layanan pelanggan.", en: "Seleris LieXpose analyzes live vocal patterns to detect dishonesty, enabling instant risk assessment in insurance, hiring, and customer service." } },
      { title: { id: "Penerapan Lintas Industri dan Peluncuran Inti", en: "Multi Industry Applications & Core Rollout" }, description: { id: "Platform ini akan menambahkan analisis kecerdasan emosional pada Q1 2026 dan dukungan multibahasa pada Q2 2026 untuk sektor asuransi, HR, dan layanan pelanggan.", en: "The platform will add emotional intelligence analysis in Q1 2026 and multi-language support in Q2 2026 for insurance, HR, and customer service sectors." } },
      { title: { id: "Integrasi Sistem Mulus dan Peringatan Khusus", en: "Seamless System Integration & Custom Alerts" }, description: { id: "LieXpose terintegrasi dengan call center dan alur kerja perusahaan, menyediakan peringatan real-time, ambang batas yang dapat disesuaikan, serta jejak audit untuk investigasi dan kepatuhan.", en: "LieXpose integrates with call centers and enterprise workflows, offering real-time alerts, customizable thresholds, and audit trails for investigations and compliance." } },
    ],
  },
  {
    key: 'credit',
    year: 2026,
    quarter: 1,
    title: { id: "Seleris Credit", en: "Seleris Credit" },
    subtitle: { id: "Inteligensi Underwriting Asuransi Jiwa Kredit Berbasis AI", en: "AI-Powered Credit Life Underwriting Intelligence" },
    description: { id: "Seleris Credit adalah platform underwriting asuransi jiwa kredit berbasis AI yang mengubah cara perusahaan asuransi dan lembaga keuangan menilai risiko mortalitas debitur. Dengan memadukan kecerdasan buatan, ilmu aktuaria, dan analitik prediktif, Seleris Credit memungkinkan keputusan underwriting yang lebih cepat, objektif, dan prudent untuk produk asuransi berbasis kredit.", en: "Seleris Credit is an AI-driven credit life underwriting platform that transforms how insurers and financial institutions assess debtor mortality risk. By leveraging artificial intelligence, actuarial science, and predictive analytics, Seleris Credit enables faster, more objective, and prudent underwriting decisions for credit-linked insurance products." },
    points: [
      { title: { id: "Underwriting Asuransi Jiwa Kredit dan Skoring Risiko Otomatis", en: "Automated Credit Life Underwriting & Risk Scoring" }, description: { id: "Seleris Credit mengotomatiskan keputusan underwriting dengan menganalisis tanda vital, biomarker kesehatan, dan indikator risiko penyakit untuk menghasilkan keputusan real-time seperti Accepted Standard, Accepted Sub-Standard, atau Declined.", en: "Seleris Credit automates underwriting decisions by analyzing vital signs, health biomarkers, and disease risk indicators to generate real-time underwriting outcomes such as Accepted Standard, Accepted Sub-Standard, or Declined." } },
      { title: { id: "Extra Mortality Kuantitatif dan Penilaian Risiko Prediktif", en: "Quantitative Extra Mortality & Predictive Risk Assessment" }, description: { id: "Platform ini menghitung nilai extra mortality memakai model prediktif berbasis AI, sehingga perusahaan asuransi dapat mengukur risiko kesehatan secara akurat sekaligus menekan subjektivitas dan meningkatkan keberlanjutan portofolio.", en: "The platform calculates extra mortality values using AI-based predictive models, enabling insurers to quantify health-related risks accurately while reducing subjectivity and improving portfolio sustainability." } },
      { title: { id: "Integrasi Mulus dan Pelaporan Siap Regulasi", en: "Seamless Integration & Regulatory-Ready Reporting" }, description: { id: "Seleris Credit terintegrasi dengan sistem asuransi, perbankan, dan pembiayaan, menyajikan log underwriting terstruktur, laporan siap audit, dan transparansi keputusan yang selaras dengan manajemen risiko prudent serta standar regulasi.", en: "Seleris Credit integrates with insurance, banking, and financing systems, delivering structured underwriting logs, audit-ready reports, and decision transparency aligned with prudent risk management and regulatory standards." } },
    ],
  },
  {
    key: 'propscan',
    year: 2026,
    quarter: 2,
    title: { id: "Seleris PropScan", en: "Seleris PropScan" },
    subtitle: { id: "Revolusi Penilaian Properti", en: "Property Assessment Revolution" },
    description: { id: "Seleris PropScan adalah platform penilaian properti berbasis AI yang merevolusi cara industri properti dan asuransi mengevaluasi aset dengan memadukan computer vision canggih, analitik prediktif, dan teknologi pemodelan 3D.", en: "Seleris PropScan is an AI-driven property assessment platform that revolutionizes the way real estate and insurance industries evaluate properties by combining advanced computer vision, predictive analytics, and 3D modeling technologies." },
    points: [
      { title: { id: "Valuasi Properti dan Penilaian Kondisi Otomatis", en: "Automated Property Valuation & Condition Assessment" }, description: { id: "Seleris PropScan memakai AI dan pemodelan 3D untuk menilai properti dan memeriksa struktur, mempercepat penjualan, klaim, dan pemeliharaan.", en: "Seleris PropScan uses AI and 3D modeling to value properties and check structures, speeding sales, claims, and maintenance." } },
      { title: { id: "Penerapan Lintas Industri dan Rencana Peluncuran", en: "Comprehensive Industry Applications & Rollout Plan" }, description: { id: "PropScan diluncurkan pada Q2 2026 untuk properti, asuransi, dan manajemen fasilitas, dengan pemeliharaan prediktif pada Q3 dan pemindaian drone pada Q4.", en: "PropScan launches in Q2 2026 for real estate, insurance, and facility management, with predictive maintenance in Q3 and drone scanning in Q4." } },
      { title: { id: "Integrasi Sistem Mulus dan Pelaporan Khusus", en: "Seamless System Integration & Custom Reporting" }, description: { id: "Platform ini terhubung dengan sistem properti, asuransi, dan real estat, menyediakan laporan, log, dan visual untuk mempermudah pengambilan keputusan dan audit.", en: "The platform connects with property, insurance, and real estate systems, providing reports, logs, and visuals to ease decisions and audits." } },
    ],
  },
  {
    key: 'fraudguard',
    year: 2026,
    quarter: 3,
    title: { id: "Seleris FraudGuard", en: "Seleris FraudGuard" },
    subtitle: { id: "Rangkaian Pencegahan Fraud Menyeluruh", en: "Comprehensive Fraud Prevention Suite" },
    description: { id: "Seleris FraudGuard adalah rangkaian pencegahan fraud berbasis AI yang menyeluruh, memadukan deteksi multi-modal, analitik prediktif, pemantauan adaptif, pemodelan risiko lanjutan, dan analisis perilaku untuk mengenali serta menekan aktivitas penipuan sebelum berdampak pada bisnis.", en: "Seleris FraudGuard is a comprehensive AI-driven fraud prevention suite that combines multi-modal detection, predictive analytics, adaptive monitoring, advanced risk modeling, and behavioral analysis to identify and mitigate fraudulent activities before they impact businesses." },
    points: [
      { title: { id: "Deteksi Fraud Multi-Modal dan Pencegahan Prediktif", en: "Multi-Modal Fraud Detection & Predictive Prevention" }, description: { id: "FraudGuard memakai data transaksi, perilaku, perangkat, dan biometrik untuk mengenali aktivitas mencurigakan, memprediksi dan memberi peringatan fraud sebelum terjadi.", en: "FraudGuard uses transaction, behavior, device, and biometric data to spot suspicious activity, predicting and alerting on fraud before it happens." } },
      { title: { id: "Strategi Peluncuran, Pertumbuhan, dan Ekspansi", en: "Launch, Growth & Expansion Strategy" }, description: { id: "FraudGuard hadir pada Q3 2026 untuk deteksi fraud di asuransi, perbankan, dan e-commerce, menambahkan verifikasi identitas pada Q1 2027 dan simulasi anomali AI pada Q2 2027.", en: "FraudGuard debuts in Q3 2026 for insurance, banking, and e-commerce fraud detection, adding ID verification in Q1 2027 and AI anomaly simulation in Q2 2027." } },
      { title: { id: "Integrasi Mulus dan Pemantauan Real-Time", en: "Seamless Integration & Real-Time Monitoring" }, description: { id: "FraudGuard terintegrasi dengan sistem perusahaan, menyediakan dasbor real-time, peringatan khusus, dan laporan otomatis untuk respons ancaman yang cepat dan patuh regulasi.", en: "FraudGuard integrates with enterprise systems, offering real-time dashboards, custom alerts, and automated reports for fast, compliant threat response." } },
    ],
  },
  {
    key: 'vitalscan',
    year: 2026,
    quarter: 4,
    title: { id: "Seleris VitalScan", en: "Seleris VitalScan" },
    subtitle: { id: "Platform pemantauan kesehatan canggih", en: "Advanced health monitoring platform" },
    description: { id: "Seleris VitalScan adalah platform pemantauan kesehatan canggih yang memadukan perangkat medis berbasis IoT dengan analitik kesehatan prediktif dan diagnostik berbasis AI untuk menghadirkan wawasan real-time yang berkelanjutan dan sangat akurat tentang kondisi seseorang.", en: "Seleris VitalScan is an advanced health monitoring platform that combines IoT-enabled medical devices with predictive health analytics and AI-driven diagnostics to provide continuous, highly accurate, real-time insights into an individual's well-being." },
    points: [
      { title: { id: "Pemantauan Kesehatan Berkelanjutan dan Peringatan Dini", en: "Continuous Health Monitoring & Early Alerts" }, description: { id: "VitalScan memantau tanda vital secara real-time dan memakai peringatan dini untuk mendeteksi masalah seperti penyakit jantung, gangguan pernapasan, dan kelelahan kronis.", en: "VitalScan tracks vitals in real time and uses early warnings to detect issues like heart disease, respiratory illness, and chronic fatigue." } },
      { title: { id: "Penerapan Tersasar di Berbagai Sektor", en: "Targeted Applications Across Sectors" }, description: { id: "VitalScan melayani sektor kesehatan, wellness korporasi, dan perawatan lansia, memberikan wawasan untuk perawatan jangka panjang, kesehatan kerja, dan pemantauan jarak jauh.", en: "VitalScan serves healthcare, corporate wellness, and elder care, delivering insights for long-term care, workplace health, and remote monitoring." } },
      { title: { id: "Integrasi IoT dan Analitik Kesehatan Prediktif", en: "IoT Integration & Predictive Health Analytics" }, description: { id: "VitalScan memakai perangkat wearable IoT dan model prediktif untuk memperkirakan risiko kesehatan, terintegrasi dengan sistem medis dan penyimpanan cloud yang aman demi menjaga privasi dan kepatuhan.", en: "VitalScan uses IoT wearables and predictive models to forecast health risks, integrating with medical systems and secure cloud storage to ensure privacy and compliance." } },
    ],
  },
  {
    key: 'enterprise-suite',
    year: 2027,
    quarter: null,
    title: { id: "Seleris Enterprise Suite", en: "Seleris Enterprise Suite" },
    subtitle: { id: "Platform manajemen AI terintegrasi", en: "Integrated AI management platform" },
    description: { id: "Seleris Enterprise Suite adalah platform manajemen AI terintegrasi generasi baru yang dirancang untuk menyatukan dan mengoptimalkan seluruh produk Seleris dalam satu dasbor yang cerdas, aman, skalabel, dan mudah digunakan demi wawasan bisnis yang menyeluruh.", en: "Seleris Enterprise Suite is a next-generation integrated AI management platform designed to unify and optimize the operation of all Seleris products under a single, intelligent, secure, scalable, and user-friendly dashboard for seamless business insights" },
    points: [
      { title: { id: "Dasbor Terpadu dan Analitik Lintas Produk", en: "Unified Dashboard & Cross-Product Analytics" }, description: { id: "Seleris Enterprise Suite memusatkan seluruh solusi Seleris, sehingga organisasi dapat memantau performa, menganalisis tren, dan memperoleh wawasan real-time lintas produk.", en: "Seleris Enterprise Suite centralizes all Seleris solutions, letting organizations track performance, analyze trends, and gain real-time insights across products." } },
      { title: { id: "Single Sign-On dan Kontrol Akses yang Ringkas", en: "Single Sign-On & Streamlined Access Control" }, description: { id: "Platform ini dilengkapi SSO kelas enterprise untuk login yang aman, akses berbasis peran, dan proses onboarding pengguna yang mudah serta efisien.", en: "The platform features enterprise-grade SSO for secure logins, role-based access, and easy user onboarding with enhanced efficiency." } },
      { title: { id: "Pelaporan Terpusat dan Business Intelligence Lanjutan", en: "Centralized Reporting & Advanced Business Intelligence" }, description: { id: "Dengan perangkat BI untuk laporan khusus, analitik prediktif, dan pemantauan KPI, suite ini memberi pimpinan gambaran operasional yang utuh untuk keputusan yang lebih tepat.", en: "With BI tools for custom reports, predictive analytics, and KPI tracking, the suite gives leaders a full view of operations for smarter decisions." } },
    ],
  },
  {
    key: 'intelligence-hub',
    year: 2028,
    quarter: null,
    title: { id: "Seleris Intelligence Hub", en: "Seleris Intelligence Hub" },
    subtitle: { id: "Platform keputusan strategis berbasis AI", en: "AI-powered strategic decision platform" },
    description: { id: "Seleris Intelligence Hub adalah platform keputusan strategis berbasis AI yang dirancang untuk memberi organisasi wawasan prediktif mendalam, intelijen pasar, dan rekomendasi otomatis demi pengambilan keputusan bisnis yang lebih cepat, cerdas, dan berbasis data.", en: "Seleris Intelligence Hub is an AI-powered strategic decision platform engineered to provide organizations with deep predictive insights, market intelligence, and automated recommendations for faster, smarter, and more data-driven, actionable, business focused decision-making" },
    points: [
      { title: { id: "Analitik Prediktif Lintas Bidang Bisnis", en: "Predictive Analytics Across Multiple Business Domains" }, description: { id: "Seleris Intelligence Hub memakai machine learning atas data historis dan real-time untuk memproyeksikan kebutuhan penjualan, operasional, keuangan, dan rantai pasok, membantu pimpinan bertindak sebelum masalah muncul.", en: "Seleris Intelligence Hub uses machine learning on past and real-time data to forecast sales, operations, finance, and supply chain needs, helping leaders act before challenges arise." } },
      { title: { id: "Intelijen Pasar dan Deteksi Tren", en: "Market Intelligence & Trend Detection" }, description: { id: "Platform ini memantau data global dan industri untuk mengenali tren, langkah pesaing, dan disrupsi, sehingga bisnis dapat menyesuaikan strategi lebih awal.", en: "The platform monitors global and industry data to detect trends, competitor moves, and disruptions, helping businesses adjust strategies early." } },
      { title: { id: "Rekomendasi Otomatis dan Perangkat Perencanaan Strategis", en: "Automated Recommendation & Strategic Planning Tools" }, description: { id: "Sistem ini menyajikan rekomendasi berbasis data lengkap dengan simulasi dan analisis dampak untuk memandu investasi, alokasi sumber daya, dan perencanaan strategis.", en: "The system provides data-driven recommendations with simulations and impact analysis to guide investment, resource allocation, and strategic planning." } },
    ],
  },
]

export function roadmapByKey(key: string): RoadmapItem | undefined {
  return ROADMAP.find((item) => item.key === key)
}
