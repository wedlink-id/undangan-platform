/**
 * Filter kata terlarang untuk ucapan (docs/05 §13, docs/08 §7).
 * Daftar kata disimpan di database (tabel `blocked_words`) agar bisa diubah
 * admin/reseller tanpa deploy.
 */

/** Daftar bawaan — dipakai seed & repository mock. */
export const DEFAULT_BLOCKED_WORDS: readonly string[] = [
  'anjing',
  'bangsat',
  'bajingan',
  'bego',
  'goblok',
  'idiot',
  'jancok',
  'kampret',
  'kimak',
  'kontol',
  'memek',
  'ngentot',
  'pepek',
  'sialan',
  'tai',
  'tolol',
];

const LEET_MAP: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '8': 'b',
  '@': 'a',
  $: 's',
};

/** Normalisasi sederhana: huruf kecil, tanpa aksen, angka/simbol leet → huruf. */
export function normalizeText(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[0134578@$]/g, (char) => LEET_MAP[char] ?? char)
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Kata terlarang pertama yang ditemukan, atau null. */
export function findBlockedWord(text: string, words: readonly string[]): string | null {
  if (words.length === 0) return null;
  const normalized = normalizeText(text);
  if (!normalized) return null;

  for (const word of words) {
    const target = normalizeText(word);
    if (!target) continue;
    const pattern = new RegExp(
      `(^|\\s)${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`,
      'i',
    );
    if (pattern.test(normalized)) return word;
  }
  return null;
}

/** Ubah kata terlarang menjadi bintang (untuk moderasi lunak/arsip). */
export function maskBlockedWords(text: string, words: readonly string[]): string {
  let result = text;
  for (const word of words) {
    const pattern = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    result = result.replace(pattern, '*'.repeat(word.length));
  }
  return result;
}
