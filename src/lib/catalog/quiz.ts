import type { ColorFamilyId } from '@/lib/catalog/colors';
import { themeMatchesGaya, themeMatchesWarna } from '@/lib/catalog/query';
import type { CatalogTheme } from '@/lib/catalog/types';

/**
 * Kuis pencari tema 3 pertanyaan (Fase 26B, docs/22 §2).
 *
 * Semua bobot pencocokan hidup di data (`QUIZ_QUESTIONS`), bukan di kode alur:
 * menambah opsi tinggal menambah entri. Fungsi di sini murni (tanpa DOM) supaya
 * skor bisa diuji dan dipakai di server maupun klien.
 *
 * Tiap opsi menjawab salah satu dimensi katalog yang sudah ada — gaya
 * (`themeMatchesGaya`), warna (`themeMatchesWarna`), atau tag bebas. Jadi kuis
 * tidak mengarang kosakata baru yang tidak bisa difilter katalog.
 */

export interface QuizWeights {
  /** Id chip gaya katalog (lihat `GAYA_CHIPS`). */
  gaya?: string[];
  /** Keluarga warna katalog (lihat `COLOR_CHIPS`). */
  warna?: ColorFamilyId[];
  /** Tag tema persis (dicocokkan ke `theme.tags`). */
  tags?: string[];
}

export interface QuizOption {
  id: string;
  label: string;
  weights: QuizWeights;
}

export interface QuizQuestion {
  id: 'gaya' | 'suasana' | 'warna';
  prompt: string;
  options: QuizOption[];
}

/** Tiga pertanyaan: gaya, suasana, warna (docs/22 §2). Bobot = data. */
export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'gaya',
    prompt: 'Gaya mana yang paling kalian suka?',
    options: [
      { id: 'adat', label: 'Adat & tradisi', weights: { gaya: ['adat'] } },
      { id: 'minimalis', label: 'Minimalis & bersih', weights: { gaya: ['minimalis'] } },
      { id: 'floral', label: 'Floral & romantis', weights: { gaya: ['floral'] } },
      { id: 'islami', label: 'Islami & tenang', weights: { gaya: ['islami'] } },
      { id: 'luxury', label: 'Mewah & berkilau', weights: { gaya: ['elegan', 'dark'] } },
      { id: 'modern', label: 'Modern & segar', weights: { gaya: ['fleksibel'] } },
    ],
  },
  {
    id: 'suasana',
    prompt: 'Suasana yang kalian bayangkan?',
    options: [
      { id: 'hangat', label: 'Hangat & kekeluargaan', weights: { tags: ['hangat', 'alam'] } },
      { id: 'elegan', label: 'Elegan & berkelas', weights: { tags: ['emas', 'elegan'] } },
      { id: 'ceria', label: 'Ceria & penuh warna', weights: { tags: ['cerah', 'pastel'] } },
      { id: 'tenang', label: 'Tenang & menenangkan', weights: { tags: ['tenang', 'bersih'] } },
    ],
  },
  {
    id: 'warna',
    prompt: 'Warna yang paling menarik untuk kalian?',
    options: [
      { id: 'merah', label: 'Merah & maroon', weights: { warna: ['merah'] } },
      { id: 'pink', label: 'Pink & rose', weights: { warna: ['pink'] } },
      { id: 'kuning', label: 'Emas & krem', weights: { warna: ['kuning'] } },
      { id: 'hijau', label: 'Hijau & sage', weights: { warna: ['hijau'] } },
      { id: 'biru', label: 'Biru & navy', weights: { warna: ['biru'] } },
      { id: 'netral', label: 'Hitam & netral', weights: { warna: ['netral'] } },
    ],
  },
];

export type QuizAnswers = Partial<Record<QuizQuestion['id'], string>>;

export interface QuizMatch {
  theme: CatalogTheme;
  score: number;
}

/** Jumlah poin per kecocokan dimensi. Gaya & warna berbobot penuh, tag 1. */
const GAYA_POINTS = 3;
const WARNA_POINTS = 3;
const TAG_POINTS = 2;

function optionFor(question: QuizQuestion, answerId: string | undefined): QuizOption | undefined {
  if (!answerId) return undefined;
  return question.options.find((option) => option.id === answerId);
}

/**
 * Skor satu tema terhadap jawaban. 0 = tidak ada dimensi yang cocok.
 * Hanya menjumlahkan bobot dari pertanyaan yang benar-benar dijawab.
 */
export function scoreTheme(theme: CatalogTheme, answers: QuizAnswers): number {
  let score = 0;
  for (const question of QUIZ_QUESTIONS) {
    const option = optionFor(question, answers[question.id]);
    if (!option) continue;
    for (const gaya of option.weights.gaya ?? []) {
      if (themeMatchesGaya(theme, gaya)) score += GAYA_POINTS;
    }
    for (const warna of option.weights.warna ?? []) {
      if (themeMatchesWarna(theme, warna)) score += WARNA_POINTS;
    }
    for (const tag of option.weights.tags ?? []) {
      if (theme.tags.includes(tag)) score += TAG_POINTS;
    }
  }
  return score;
}

export interface RecommendOptions {
  /** Minimal hasil; bila kurang, isi dengan tema populer sebagai pelengkap. */
  min?: number;
  max?: number;
}

/**
 * Rekomendasi tema dari jawaban kuis.
 *
 * - Urut skor tertinggi; seri dipecah dengan pemakaian 30 hari lalu urutan redaksi.
 * - Hanya tema dengan skor > 0 bila ada cukup kandidat; kalau tidak, dilengkapi
 *   tema populer agar hasil tidak kosong (tidak mengarang skor).
 * - Batas `min`/`max` dijaga supaya UI selalu menampilkan 3–6 tema.
 */
export function recommendThemes(
  themes: CatalogTheme[],
  answers: QuizAnswers,
  { min = 3, max = 6 }: RecommendOptions = {},
): CatalogTheme[] {
  const scored: QuizMatch[] = themes
    .map((theme) => ({ theme, score: scoreTheme(theme, answers) }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.theme.usageCount30d - a.theme.usageCount30d ||
        a.theme.sortOrder - b.theme.sortOrder,
    );

  const matched = scored.filter((entry) => entry.score > 0).map((entry) => entry.theme);
  if (matched.length >= min) return matched.slice(0, max);

  // Lengkapi dengan tema populer yang belum masuk hasil (skor 0 tetap disertakan
  // hanya sebagai pelengkap, urutan tetap dari skor/pemakaian di atas).
  const seen = new Set(matched.map((theme) => theme.slug));
  const filler = scored
    .map((entry) => entry.theme)
    .filter((theme) => !seen.has(theme.slug))
    .sort((a, b) => b.usageCount30d - a.usageCount30d || a.sortOrder - b.sortOrder);

  return [...matched, ...filler].slice(0, Math.max(min, Math.min(max, matched.length || max)));
}

/** Semua pertanyaan terjawab? */
export function isQuizComplete(answers: QuizAnswers): boolean {
  return QUIZ_QUESTIONS.every((question) => Boolean(answers[question.id]));
}

/**
 * Tautan filter katalog dari jawaban: dimensi gaya & warna pertama yang dipilih.
 * Dipakai tombol "Lihat semua dengan filter ini".
 */
export function quizFilterHref(answers: QuizAnswers): string {
  const params = new URLSearchParams();
  const gayaAnswers = QUIZ_QUESTIONS.find((question) => question.id === 'gaya');
  const warnaAnswers = QUIZ_QUESTIONS.find((question) => question.id === 'warna');
  const gayaOption = gayaAnswers ? optionFor(gayaAnswers, answers.gaya) : undefined;
  const warnaOption = warnaAnswers ? optionFor(warnaAnswers, answers.warna) : undefined;
  const gaya = gayaOption?.weights.gaya?.[0];
  const warna = warnaOption?.weights.warna?.[0];
  if (gaya) params.set('gaya', gaya);
  if (warna) params.set('warna', warna);
  const query = params.toString();
  return query ? `/design?${query}#semua-desain` : '/design#semua-desain';
}
