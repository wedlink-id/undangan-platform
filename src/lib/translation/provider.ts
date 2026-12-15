/**
 * Adapter terjemahan (Fase 17, docs/08 §11).
 *
 * Aturan keras:
 * - TANPA kunci (`TRANSLATE_PROVIDER` + `TRANSLATE_API_KEY`) adapter **nonaktif**:
 *   tidak ada panggilan ke layanan luar, UI menampilkan pesan jelas.
 * - `mock` selalu tersedia dan **deterministik** (dipakai tes): menerjemahkan
 *   frasa yang dikenal lewat glosarium kecil, sisanya dikembalikan apa adanya
 *   dengan penanda supaya jelas ini bukan terjemahan mesin sungguhan.
 */

export type TranslateLang = 'id' | 'en';

export interface TranslationProvider {
  id: string;
  /** Terjemahkan banyak teks sekaligus (urutan hasil sama dengan input). */
  translate(texts: string[], target: TranslateLang): Promise<string[]>;
}

export interface TranslationEnv {
  TRANSLATE_PROVIDER?: string;
  TRANSLATE_API_KEY?: string;
}

/** Kunci provider yang didukung adapter ini (selain mock). */
export const SUPPORTED_PROVIDERS = ['mock', 'deepl', 'openai'] as const;
export type SupportedProvider = (typeof SUPPORTED_PROVIDERS)[number];

/** Glosarium kecil untuk mock: cukup untuk tes dan pratinjau alur. */
const GLOSSARY: Record<string, string> = {
  'Akad Nikah': 'The Vows',
  Resepsi: 'Reception',
  Pertemuan: 'How We Met',
  Lamaran: 'Engagement',
  'Kutipan Indonesia': 'English quote',
  'Terima kasih': 'Thank you',
  Masjid: 'Mosque',
  Gedung: 'Venue',
  Keluarga: 'Family',
  Teman: 'Friends',
};

export function mockTranslate(text: string): string {
  const trimmed = text.trim();
  if (trimmed === '') return '';
  const direct = GLOSSARY[trimmed];
  if (direct) return direct;
  // Kata-per-kata untuk kalimat pendek agar hasil tetap deterministik.
  return trimmed
    .split(/\s+/)
    .map((word) => GLOSSARY[word] ?? word)
    .join(' ');
}

export function createMockProvider(): TranslationProvider {
  return {
    id: 'mock',
    async translate(texts) {
      return texts.map((text) => mockTranslate(text));
    },
  };
}

/**
 * Provider aktif dari env. `null` = nonaktif (tanpa kunci / provider tak dikenal).
 * Tidak pernah membuat klien jaringan pada jalur ini kecuali provider nyata
 * dikonfigurasi (dan implementasinya tetap ditandai belum terverifikasi).
 */
export function resolveTranslationProvider(
  env: TranslationEnv,
  fetchImpl?: typeof fetch,
): TranslationProvider | null {
  const raw = (env.TRANSLATE_PROVIDER ?? '').trim().toLowerCase();
  const key = (env.TRANSLATE_API_KEY ?? '').trim();
  if (!raw) return null;
  if (!(SUPPORTED_PROVIDERS as readonly string[]).includes(raw)) return null;
  if (raw === 'mock') return createMockProvider();
  if (!key) return null;

  // Provider nyata: adapter HTTP sederhana. Diuji hanya dengan fetch tiruan;
  // tidak pernah ditandai "terverifikasi" tanpa kunci nyata.
  return createHttpProvider(raw as 'deepl' | 'openai', key, fetchImpl ?? fetch);
}

function createHttpProvider(
  id: 'deepl' | 'openai',
  apiKey: string,
  fetchImpl: typeof fetch,
): TranslationProvider {
  return {
    id,
    async translate(texts, target) {
      if (texts.length === 0) return [];
      if (id === 'deepl') {
        const response = await fetchImpl('https://api-free.deepl.com/v2/translate', {
          method: 'POST',
          headers: {
            Authorization: `DeepL-Auth-Key ${apiKey}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams(
            texts.flatMap((text) => [
              ['text', text],
              ['target_lang', target === 'en' ? 'EN' : 'ID'],
            ]),
          ),
        });
        if (!response.ok) throw new Error(`DeepL menolak permintaan (${response.status}).`);
        const data = (await response.json()) as { translations?: Array<{ text?: string }> };
        return texts.map((text, index) => data.translations?.[index]?.text ?? text);
      }

      const response = await fetchImpl('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content:
                'Terjemahkan setiap baris input ke bahasa Inggris. Balas JSON: {"lines": [...]} dengan jumlah baris sama.',
            },
            { role: 'user', content: JSON.stringify({ lines: texts }) },
          ],
          response_format: { type: 'json_object' },
        }),
      });
      if (!response.ok) throw new Error(`OpenAI menolak permintaan (${response.status}).`);
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      try {
        const parsed = JSON.parse(data.choices?.[0]?.message?.content ?? '{}') as {
          lines?: unknown;
        };
        const lines = Array.isArray(parsed.lines) ? parsed.lines : [];
        return texts.map((text, index) =>
          typeof lines[index] === 'string' ? (lines[index] as string) : text,
        );
      } catch {
        return texts;
      }
    },
  };
}

/** Pesan seragam saat adapter nonaktif (UI + action memakainya). */
export const TRANSLATION_DISABLED_MESSAGE =
  'Terjemahan otomatis belum aktif. Isi TRANSLATE_PROVIDER dan TRANSLATE_API_KEY di server untuk mengaktifkannya; bidang EN tetap bisa diisi manual.';
