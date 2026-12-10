/**
 * Keluarga warna katalog (docs/12 §2.2 + docs/21 §1).
 *
 * Halaman detail tema menautkan tag warnanya ke filter katalog (`?warna=`),
 * jadi kita butuh kosakata warna yang stabil dan bisa dihitung dari data nyata
 * (hex palet tema & swatch varian), bukan daftar nama yang dikarang per tema.
 *
 * Catatan desain: merah dan maroon berada di sekitar 350° sehingga digabung
 * dalam satu keluarga, sedangkan rose (≈330°) cukup jauh untuk dipisah menjadi
 * "pink & rose" tanpa membuat tombol filter mengejutkan.
 * Semua fungsi di sini murni supaya bisa diuji tanpa DOM.
 */

export type ColorFamilyId =
  'merah' | 'pink' | 'oranye' | 'kuning' | 'hijau' | 'biru' | 'ungu' | 'netral';

export interface ColorChip {
  id: ColorFamilyId;
  label: string;
  /** Warna contoh untuk titik di chip (bukan warna tema mana pun). */
  swatch: string;
}

/** Urutan chip warna di katalog; 7 keluarga sudah mewakili seluruh palet kita. */
export const COLOR_CHIPS: ColorChip[] = [
  { id: 'merah', label: 'Merah & maroon', swatch: '#8c2f39' },
  { id: 'pink', label: 'Pink & rose', swatch: '#f472b6' },
  { id: 'oranye', label: 'Oranye & terakota', swatch: '#c2410c' },
  { id: 'kuning', label: 'Emas & krem', swatch: '#c8a24a' },
  { id: 'hijau', label: 'Hijau & sage', swatch: '#3f6212' },
  { id: 'biru', label: 'Biru & navy', swatch: '#1e3a5f' },
  { id: 'ungu', label: 'Ungu & lavender', swatch: '#6d28d9' },
  { id: 'netral', label: 'Hitam & netral', swatch: '#1c1917' },
];

export const COLOR_IDS: ReadonlySet<string> = new Set(COLOR_CHIPS.map((chip) => chip.id));

/** #rgb / #rrggbb / #rrggbbaa → [r, g, b] 0–255, atau null bila bukan hex. */
export function parseHex(input: string): [number, number, number] | null {
  const hex = input.trim().replace(/^#/, '');
  if (!/^[0-9a-f]{3}$|^[0-9a-f]{6}$|^[0-9a-f]{8}$/i.test(hex)) return null;
  const expanded =
    hex.length === 3
      ? hex
          .split('')
          .map((char) => char + char)
          .join('')
      : hex.slice(0, 6);
  const value = Number.parseInt(expanded, 16);
  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}

/**
 * Hex → keluarga warna. Ambang sengaja dibuat kasar: yang penting dua tema
 * sewarna jatuh di keluarga yang sama, bukan presisi persepsi warna.
 * Saturasi rendah (abu, hitam, putih) → `netral`.
 */
export function colorFamily(hex: string): ColorFamilyId | null {
  const rgb = parseHex(hex);
  if (!rgb) return null;
  const [r, g, b] = rgb.map((value) => value / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const delta = max - min;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));

  // Abu-abu, hitam, dan putih tidak punya hue yang berarti.
  if (saturation < 0.18) return 'netral';

  let hue: number;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  hue = (hue * 60 + 360) % 360;

  // Krem dan gading terang berkekuatan hangat terbaca "emas & krem", bukan oranye.
  if (lightness >= 0.85 && hue >= 20 && hue <= 70) return 'kuning';

  // Batas 38° memisahkan emas/champagne (kuning) dari terakota (oranye),
  // dan 310° memisahkan rose (pink) dari lavender (ungu).
  if (hue < 15 || hue >= 345) return 'merah';
  if (hue < 38) return 'oranye';
  if (hue < 70) return 'kuning';
  if (hue < 165) return 'hijau';
  if (hue < 255) return 'biru';
  if (hue < 310) return 'ungu';
  return 'pink';
}

/** Keluarga warna dari daftar hex (duplikat dibuang, hex asing diabaikan). */
export function colorFamilies(hexes: readonly string[]): ColorFamilyId[] {
  const found = new Set<ColorFamilyId>();
  for (const hex of hexes) {
    const family = colorFamily(hex);
    if (family) found.add(family);
  }
  return [...found];
}
