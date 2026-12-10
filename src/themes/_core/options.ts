/**
 * Opsi tampilan per tema (Fase 25C, docs/21 §2).
 *
 * `ThemeManifest.options` menyatakan opsi yang benar-benar didukung sebuah
 * tema; `invitations.design.options` menyimpan pilihan pemilik. Dua aturan
 * dokumen dijaga di sini:
 * 1. Kunci asing dibuang (nilai dari tema lain tidak ikut terbawa).
 * 2. Nilai dengan kunci yang sama dipertahankan saat tema berganti.
 *
 * Semua fungsi murni supaya bisa diuji tanpa DOM/server.
 */

export type ThemeOptionType = 'color' | 'range' | 'choice' | 'toggle';

export interface ThemeOptionDef {
  key: string;
  label: string;
  type: ThemeOptionType;
  default: string | number | boolean;
  /** Untuk `range`: batas nilai. */
  min?: number;
  max?: number;
  /** Untuk `choice`: pilihan yang sah. */
  choices?: ReadonlyArray<{ value: string; label: string }>;
  hint?: string;
}

export type ThemeOptionValues = Record<string, string | number | boolean>;

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export const COVER_STYLES = [
  { value: 'default', label: 'Default' },
  { value: 'modern', label: 'Modern' },
  { value: 'top', label: 'Atas' },
  { value: 'space-between', label: 'Terpisah' },
] as const;

export const IMAGE_MODES = [
  { value: 'foto', label: 'Foto' },
  { value: 'ilustrasi', label: 'Ilustrasi' },
  { value: 'tanpa-foto', label: 'Tanpa foto' },
] as const;

/** Enam opsi yang disetujui pemilik (§5.4 no. 5). */
export const SHARED_OPTIONS = {
  coverOverlay: {
    key: 'coverOverlay',
    label: 'Warna overlay cover',
    type: 'color',
    default: '#000000',
    hint: 'Lapisan warna di atas latar cover.',
  },
  coverOverlayOpacity: {
    key: 'coverOverlayOpacity',
    label: 'Opacity overlay',
    type: 'range',
    default: 0,
    min: 0,
    max: 80,
    hint: '0 = tanpa lapisan, 80 = paling pekat.',
  },
  coverTextColor: {
    key: 'coverTextColor',
    label: 'Warna teks cover',
    type: 'color',
    default: '#1c1917',
    hint: 'Berlaku untuk seluruh teks di cover.',
  },
  coverStyle: {
    key: 'coverStyle',
    label: 'Gaya cover',
    type: 'choice',
    default: 'default',
    choices: COVER_STYLES,
  },
  showGuestName: {
    key: 'showGuestName',
    label: 'Tampilkan nama tamu',
    type: 'toggle',
    default: true,
  },
  imageMode: {
    key: 'imageMode',
    label: 'Mode gambar',
    type: 'choice',
    default: 'foto',
    choices: IMAGE_MODES,
  },
} satisfies Record<string, ThemeOptionDef>;

/** Enam kunci yang boleh dipakai tema. */
export const OPTION_KEYS = Object.keys(SHARED_OPTIONS);

function coerce(def: ThemeOptionDef, raw: unknown): string | number | boolean | null {
  if (def.type === 'toggle') return typeof raw === 'boolean' ? raw : null;
  if (def.type === 'color') {
    return typeof raw === 'string' && HEX.test(raw.trim()) ? raw.trim().toLowerCase() : null;
  }
  if (def.type === 'range') {
    const value = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isFinite(value)) return null;
    const min = def.min ?? 0;
    const max = def.max ?? 100;
    return Math.min(Math.max(Math.round(value), min), max);
  }
  // choice
  if (typeof raw !== 'string') return null;
  return def.choices?.some((choice) => choice.value === raw) ? raw : null;
}

/**
 * Bersihkan pilihan terhadap definisi tema aktif: kunci asing hilang, nilai di
 * luar batas dijepit/ditolak, nilai rusak kembali ke default manifest.
 */
export function resolveThemeOptions(
  defs: readonly ThemeOptionDef[] | undefined,
  raw: Record<string, unknown> | null | undefined,
): ThemeOptionValues {
  const result: ThemeOptionValues = {};
  for (const def of defs ?? []) {
    const cleaned = coerce(def, raw?.[def.key]);
    result[def.key] = cleaned ?? def.default;
  }
  return result;
}

/** Opsi pilihan pemilik saja (tanpa default), untuk disimpan apa adanya. */
export function pickKnownOptions(
  defs: readonly ThemeOptionDef[] | undefined,
  raw: Record<string, unknown> | null | undefined,
): ThemeOptionValues {
  const all = resolveThemeOptions(defs, raw);
  const result: ThemeOptionValues = {};
  for (const [key, value] of Object.entries(all)) {
    const def = (defs ?? []).find((item) => item.key === key);
    if (def && raw?.[key] !== undefined && value !== null) result[key] = value;
  }
  return result;
}

/** Baca `?opsi=`; JSON rusak menjadi objek kosong, bukan error 500. */
export function toOptionsJson(values: ThemeOptionValues): string {
  return JSON.stringify(values);
}

/** Baca `?opsi=`; JSON rusak menjadi objek kosong, bukan error 500. */
export function parseOptionsParam(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, unknown>;
  } catch {
    return {};
  }
}

/** Warna overlay + alpha untuk lapisan cover; null bila tidak perlu lapisan. */
export function overlayRgba(values: ThemeOptionValues): string | null {
  const opacity = Number(values.coverOverlayOpacity ?? 0);
  const colour = String(values.coverOverlay ?? '');
  if (!Number.isFinite(opacity) || opacity <= 0 || !HEX.test(colour)) return null;
  const alpha = Math.round((opacity / 100) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${colour}${alpha}`;
}
