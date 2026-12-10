/**
 * Aturan onboarding tanpa kata sandi (Fase 25B, docs/21 §3).
 *
 * Fungsi murni supaya bisa diuji tanpa server: memecah satu isian nama menjadi
 * mempelai, membuat slug yang aman, dan menentukan draf yang sudah kedaluwarsa.
 */

/** Hari sebelum draf akun belum-terverifikasi dibersihkan (docs/21 §3.5). */
export const DRAFT_TTL_DAYS = 7;

export interface CoupleNames {
  brideName: string;
  groomName: string;
}

function normalize(input: string): string {
  return input.replace(/\s+/g, ' ').trim();
}

/**
 * Pisahkan "Laras & Bima" / "Laras dan Bima" menjadi dua nama.
 * Bila tidak ada pemisah, seluruh teks dianggap nama mempelai pertama dan
 * pasangan dibiarkan kosong (dilengkapi di dasbor) — lebih baik daripada
 * mengarang nama yang tidak ada.
 */
export function splitCoupleName(raw: string): CoupleNames {
  const parts = normalize(raw)
    .split(/\s*(?:&|\bdan\b|\+)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);
  return { brideName: parts[0] ?? '', groomName: parts.slice(1).join(' ') };
}

/**
 * Slug dasar dari nama pasangan. Pengguna boleh mengubahnya nanti di
 * Pengaturan; di sini hanya perlu sesuatu yang stabil dan aman di URL.
 */
export function draftSlug(raw: string): string {
  return normalize(raw)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
}

/**
 * Slug pertama yang belum dipakai, dengan akhiran angka bila bentrok.
 * `isTaken` disuntikkan supaya fungsi tetap murni dan mudah diuji.
 */
export function firstFreeSlug(
  base: string,
  isTaken: (candidate: string) => boolean,
  maxAttempts = 20,
): string | null {
  const root = base || 'undangan';
  if (!isTaken(root)) return root;
  for (let index = 2; index <= maxAttempts; index += 1) {
    const candidate = `${root}-${index}`.slice(0, 48);
    if (!isTaken(candidate)) return candidate;
  }
  return null;
}

/** Draf akun belum terverifikasi yang lebih tua dari batas dianggap sampah. */
export function isStaleDraft(
  createdAt: string | Date,
  now: Date = new Date(),
  ttlDays = DRAFT_TTL_DAYS,
): boolean {
  const created = createdAt instanceof Date ? createdAt : new Date(createdAt);
  if (Number.isNaN(created.getTime())) return false;
  return now.getTime() - created.getTime() > ttlDays * 24 * 60 * 60 * 1000;
}
