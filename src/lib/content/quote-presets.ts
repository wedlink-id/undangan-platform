/** Preset ayat & kutipan (docs/08 §3). Teks Arab disimpan Unicode asli. */

export interface QuotePreset {
  id: string;
  label: string;
  text: string;
  source: string;
  arabic?: string;
  rtl?: boolean;
}

export const QUOTE_PRESETS: QuotePreset[] = [
  {
    id: 'ar-rum-21',
    label: 'QS. Ar-Rum: 21',
    text: 'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.',
    source: 'QS. Ar-Rum: 21',
    arabic: 'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً',
    rtl: true,
  },
  {
    id: 'adz-dzariyat-49',
    label: 'QS. Adz-Dzariyat: 49',
    text: 'Dan segala sesuatu Kami ciptakan berpasang-pasangan supaya kamu mengingat kebesaran Allah.',
    source: 'QS. Adz-Dzariyat: 49',
  },
  {
    id: '1-korintus-13',
    label: '1 Korintus 13:4–7',
    text: 'Kasih itu sabar; kasih itu murah hati; ia tidak cemburu. Ia tidak memegahkan diri dan tidak sombong. Ia tidak melakukan yang tidak sopan dan tidak mencari keuntungan diri sendiri.',
    source: '1 Korintus 13:4–7',
  },
  {
    id: 'kejadian-2-24',
    label: 'Kejadian 2:24',
    text: 'Sebab itu seorang laki-laki akan meninggalkan ayahnya dan ibunya dan bersatu dengan isterinya, sehingga keduanya menjadi satu daging.',
    source: 'Kejadian 2:24',
  },
  {
    id: 'umum-cinta',
    label: 'Kutipan umum',
    text: 'Cinta tidak membuat dunia berputar. Cinta adalah yang membuat perjalanan itu berharga.',
    source: 'Anonim',
  },
];

export function findQuotePreset(id: string): QuotePreset | null {
  return QUOTE_PRESETS.find((preset) => preset.id === id) ?? null;
}
