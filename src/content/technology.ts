import type { Localized } from './types'

export interface TechnologyStep {
  readonly title: Localized
  readonly body: Localized
}

export interface Technology {
  readonly id: 'sci' | 'sdv' | 'sdr'
  readonly name: string
  readonly code: string
  readonly url: string
  readonly logo: string
  readonly steps: readonly TechnologyStep[]
}

export const TECHNOLOGY_SOURCE = { label: 'seleris.ai — Technology', url: 'https://seleris.ai/seleris-chromatic-imaging' }

export const TECHNOLOGIES: readonly Technology[] = [
  {
    id: 'sci',
    name: 'Seleris Chromatic Imaging',
    code: 'SCI',
    url: 'https://seleris.ai/seleris-chromatic-imaging',
    logo: 'media/technology/sci.webp',
    steps: [
      { title: { id: "Merekam Video Aliran Darah Wajah", en: "Capturing Facial Blood Flow Video" }, body: { id: "Merekam video wajah secara real-time untuk menganalisis perubahan mikro aliran darah memakai kamera biasa. Proses ini tanpa kontak dan membantu mengekstrak sinyal fisiologis dari fluktuasi warna kulit yang terkait sirkulasi darah.", en: "Captures real-time facial video to analyze micro blood flow changes using standard cameras. This process is non-contact and helps extract physiological signals from skin color fluctuations linked to blood circulation." } },
      { title: { id: "Deteksi Objek", en: "Object Detection" }, body: { id: "Mendeteksi dan melacak area wajah serta objek relevan lainnya agar wilayah yang tepat terpantau sepanjang video. Ini meningkatkan akurasi dengan mengisolasi komponen visual utama.", en: "Detects and tracks facial areas and other relevant objects to ensure the correct region is monitored throughout the video. This improves accuracy by isolating key visual components." } },
      { title: { id: "Deteksi Kondisi Persyaratan", en: "Requirement Condition Detection" }, body: { id: "Secara otomatis memeriksa persyaratan lingkungan dan posisi seperti kualitas pencahayaan, jarak subjek, dan artefak gerakan. Ini memastikan sistem hanya memproses data visual yang layak dan andal.", en: "Automatically checks for environmental and positional requirements such as lighting quality, subject distance, and motion artifacts. This ensures the system only processes usable and reliable visual data." } },
      { title: { id: "Region of Interest (ROI)", en: "Region of Interest (ROI)" }, body: { id: "Memilih zona wajah tertentu (seperti dahi atau pipi) tempat sinyal aliran darah paling terlihat. Memfokuskan pada ROI meningkatkan kekuatan sinyal dan keandalan.", en: "Selects specific facial zones (like the forehead or cheeks) where blood flow signals are most visible. Focusing on ROI improves signal strength and reduces noise from unrelated areas." } },
      { title: { id: "Ekstraksi Sinyal Mentah (RGB)", en: "Raw (RGB) Signals Extraction" }, body: { id: "Mengekstrak nilai kanal warna (Merah, Hijau, Biru) dari ROI. Sinyal mentah ini menjadi dasar analisis fisiologis lanjutan, menangkap perubahan halus yang tak kasat mata.", en: "Extracts color channel values (Red, Green, Blue) from the ROI. These raw signals form the basis for further physiological analysis, capturing subtle changes caused by blood flow variations." } },
    ],
  },
  {
    id: 'sdv',
    name: 'Seleris Deep Vitals',
    code: 'SDV',
    url: 'https://seleris.ai/seleris-deep-vitals',
    logo: 'media/technology/sdv.webp',
    steps: [
      { title: { id: "Ekstraksi Sinyal rPPG", en: "rPPG Signals Extraction" }, body: { id: "Menurunkan sinyal remote photoplethysmography (rPPG) dari data video wajah. Sinyal ini mencerminkan tanda vital seperti detak jantung dan diekstrak tanpa kontak fisik.", en: "Derives remote photoplethysmographic (rPPG) signals from facial video data. These signals reflect vital signs such as heart rate and are extracted without physical sensors." } },
      { title: { id: "Penyaringan Sinyal", en: "Signal Filtering" }, body: { id: "Menerapkan filter pemrosesan sinyal canggih untuk memperkuat data kesehatan yang relevan sekaligus menghilangkan gangguan. Langkah ini memastikan sinyal rPPG yang diekstrak akurat.", en: "Applies advanced signal processing filters to enhance relevant health data while removing interference. This step ensures the extracted rPPG signals are clean and ready for analysis." } },
      { title: { id: "Reduksi Derau", en: "Noise Reduction" }, body: { id: "Menghilangkan gangguan seperti perubahan pencahayaan atau gerakan kepala kecil dari sinyal. Ini memperjelas indikator kesehatan dengan menyingkirkan distorsi.", en: "Removes unwanted disturbances like lighting changes or small head movements from the signal. This enhances the clarity of health indicators by eliminating signal artifacts." } },
      { title: { id: "Ekstraksi Fitur AI", en: "AI Feature Extraction" }, body: { id: "Memakai algoritma machine learning untuk mengenali pola penting dalam sinyal yang telah dibersihkan. Sistem mengenali fitur seperti variabilitas detak jantung dan lainnya.", en: "Uses machine learning algorithms to identify critical patterns in the cleaned signals. The system recognizes features such as heart rate variability and other biometric indicators." } },
      { title: { id: "Prediksi Fitur", en: "Feature Prediction" }, body: { id: "Memprediksi parameter fisiologis utama berdasarkan fitur yang diekstrak, seperti estimasi denyut nadi, laju pernapasan, dan indikator stres, sehingga penilaian menjadi cepat.", en: "Predicts key physiological parameters based on the extracted features, such as estimated pulse, respiration rate, and stress indicators enabling fast, contactless health insights." } },
    ],
  },
  {
    id: 'sdr',
    name: 'Seleris Deep Risk',
    code: 'SDR',
    url: 'https://seleris.ai/seleris-deep-risk',
    logo: 'media/technology/sdr.webp',
    steps: [
      { title: { id: "Skoring Risiko Kesehatan", en: "Health Risk Scoring" }, body: { id: "Menghasilkan skor terukur berdasarkan masukan fisiologis untuk menilai kondisi kesehatan seseorang saat ini. Skor ini membantu pengguna dan penyedia layanan memantau kondisi kesehatan.", en: "Generates a quantifiable score based on physiological input to assess an individual's current health condition. This score helps users and providers make informed wellness or diagnostic decisions." } },
      { title: { id: "Prediksi Risiko Underwriting", en: "Underwriting Risk Prediction" }, body: { id: "Memprediksi risiko underwriting asuransi dengan menganalisis data biometrik. Ini memberi perusahaan asuransi profil risiko otomatis untuk mempercepat dan memperbaiki keputusan.", en: "Predicts insurance underwriting risks by analyzing biometric data. It provides insurers with automated risk profiling to accelerate and improve decision-making accuracy." } },
      { title: { id: "Prediksi Risiko Penyakit", en: "Risk Diseases Prediction" }, body: { id: "Menilai kemungkinan penyakit kronis atau kritis dengan memadukan indikator fisiologis dan pemodelan AI. Ini membantu deteksi dini dan intervensi yang tepat sasaran.", en: "Assesses the likelihood of chronic or critical diseases by combining physiological indicators with AI modeling. It aids early detection and targeted interventions." } },
      { title: { id: "Prediksi Risiko Mortalitas/Morbiditas", en: "Mortality/Morbidity Risk Prediction" }, body: { id: "Mengestimasi potensi penurunan kesehatan atau risiko kematian memakai data biometrik dan perilaku. Wawasan ini mendukung sektor kesehatan, asuransi, dan wellness.", en: "Estimates potential health deterioration or death risk using biometric and behavioral data. This insight supports healthcare, insurance, and wellness decision-making for long-term planning." } },
    ],
  },
]

export const RPPG_INTRO = {
  eyebrow: { id: "Teknologi", en: "Technology" },
  title: { id: "Memadukan rPPG + Machine Learning Untuk Pemantauan Detak Jantung Nirsentuh", en: "Integrating rPPG + Machine Learning For Noninvasive Heart Rate Monitoring" },
  items: [
    { title: { id: "Apa itu rPPG? Memahami Dasar-dasarnya.", en: "What is rPPG? Understanding Core Basics." }, body: { id: "Metode pencitraan tanpa kontak yang mengukur detak jantung dari perubahan halus warna kulit melalui kamera.", en: "Contactless imaging method measuring heart rate from subtle skin color changes via cameras." } },
    { title: { id: "Cara Kerja rPPG Mendeteksi Jantung via Kamera..", en: "How rPPG Works in Camera Heart Sensing.." }, body: { id: "Cahaya yang dipantulkan kulit dianalisis kamera untuk mengekstrak pola aliran darah secara andal.", en: "Light reflects from skin as cameras analyze signals to extract blood flow patterns reliably." } },
    { title: { id: "Machine Learning sebagai Otak Pemrosesan", en: "Machine Learning as the Processing Brain" }, body: { id: "Machine learning menyaring gangguan gerakan dan pencahayaan untuk mengekstrak rPPG bagi prediksi detak jantung.", en: "Machine learning removes motion and lighting noise to extract rPPG for heart rate prediction." } },
    { title: { id: "Potensi Besar untuk Telemedisin Jarak Jauh.", en: "Great Potential for Remote Telemedicine." }, body: { id: "rPPG mendukung pemantauan jantung jarak jauh dengan kamera untuk layanan telemedisin mobile yang dapat diskalakan.", en: "rPPG supports remote heart monitoring using cameras for scalable mobile telemedicine care." } },
  ],
} as const
