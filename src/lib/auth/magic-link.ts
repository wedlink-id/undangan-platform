/**
 * Magic link (Fase 25B, docs/21 §3).
 *
 * Onboarding tanpa kata sandi: pengguna mendaftar dengan nama + email, langsung
 * masuk lewat sesi cookie, dan email dipakai untuk pemulihan. Token di sini:
 * - acak 32 byte (bukan berurutan, tidak bisa ditebak),
 * - sekali pakai (`consumeMagicLink` menandai `usedAt`),
 * - berumur pendek (default 15 menit).
 *
 * Penyimpanan di memori per-proses, sama seperti lapisan auth mock lainnya
 * (`lib/auth/mock-store.ts`). Saat Supabase Auth aktif, ganti dengan
 * `signInWithOtp` — bentuk fungsi sengaja dibuat kecil supaya mudah ditukar.
 */

export interface MagicLinkRecord {
  token: string;
  userId: string;
  email: string;
  purpose: 'login' | 'set-password';
  createdAt: number;
  expiresAt: number;
  usedAt: number | null;
}

export type ConsumeResult =
  | { ok: true; userId: string; email: string; purpose: MagicLinkRecord['purpose'] }
  | { ok: false; reason: 'tidak-ditemukan' | 'kedaluwarsa' | 'sudah-dipakai' };

/** Umur token; cukup untuk membuka email, tidak cukup untuk disalahgunakan. */
export const MAGIC_LINK_TTL_MS = 15 * 60 * 1000;

const GLOBAL_KEY = '__ud_magic_links__';

function store(): Map<string, MagicLinkRecord> {
  const holder = globalThis as typeof globalThis & { [GLOBAL_KEY]?: Map<string, MagicLinkRecord> };
  if (!holder[GLOBAL_KEY]) holder[GLOBAL_KEY] = new Map();
  return holder[GLOBAL_KEY];
}

function randomToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function createMagicLink(input: {
  userId: string;
  email: string;
  purpose?: MagicLinkRecord['purpose'];
  now?: number;
  ttlMs?: number;
}): MagicLinkRecord {
  const now = input.now ?? Date.now();
  const record: MagicLinkRecord = {
    token: randomToken(),
    userId: input.userId,
    email: input.email.trim().toLowerCase(),
    purpose: input.purpose ?? 'login',
    createdAt: now,
    expiresAt: now + (input.ttlMs ?? MAGIC_LINK_TTL_MS),
    usedAt: null,
  };
  store().set(record.token, record);
  return record;
}

/**
 * Pakai token. Aman untuk dipanggil berkali-kali: token yang sudah terpakai
 * tidak pernah berhasil dua kali, dan token kedaluwarsa tidak dihapus supaya
 * pengguna mendapat pesan yang jelas ("kedaluwarsa", bukan "tidak ditemukan").
 */
export function consumeMagicLink(token: string, now = Date.now()): ConsumeResult {
  const record = store().get(token);
  if (!record) return { ok: false, reason: 'tidak-ditemukan' };
  if (record.usedAt !== null) return { ok: false, reason: 'sudah-dipakai' };
  if (record.expiresAt <= now) return { ok: false, reason: 'kedaluwarsa' };
  record.usedAt = now;
  return { ok: true, userId: record.userId, email: record.email, purpose: record.purpose };
}

/** Hanya untuk test: kosongkan penyimpanan. */
export function resetMagicLinks(): void {
  store().clear();
}

/** Hanya untuk test/observabilitas: jumlah token tersimpan. */
export function magicLinkCount(): number {
  return store().size;
}

/** URL absolut untuk email; dibangun dari env agar benar di produksi. */
export function magicLinkUrl(token: string): string {
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
  return `${base}/masuk/${token}`;
}
