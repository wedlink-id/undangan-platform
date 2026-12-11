import { createHash } from 'node:crypto';

/**
 * Aturan check-in hari H (Fase 20A) — murni, tanpa I/O.
 *
 * Dipakai server action, repository mock, dan unit test. Prinsipnya:
 * - QR memakai `qr_token` acak (bukan `code` yang tampil di URL undangan),
 * - satu tamu hanya check-in sekali (idempoten, aman untuk antrean offline),
 * - nomor kedatangan naik satu per satu tanpa celah,
 * - PIN usher disimpan sebagai hash, tidak pernah sebagai teks biasa.
 */

export type CheckinMethod = 'qr' | 'cari' | 'manual';

export const CHECKIN_METHOD_LABEL: Record<CheckinMethod, string> = {
  qr: 'Pindai QR',
  cari: 'Cari nama',
  manual: 'Input manual',
};

/** Token QR 128-bit dalam hex (32 karakter). */
export function makeQrToken(random: (size: number) => Uint8Array = defaultRandom): string {
  const bytes = random(16);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function defaultRandom(size: number): Uint8Array {
  const bytes = new Uint8Array(size);
  // Web Crypto tersedia di Node 20+ dan browser; tidak ada dependensi tambahan.
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

/** Normalisasi input token: pengguna bisa menempel spasi/newline dari hasil pindai. */
export function normalizeQrToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^0-9a-f]/g, '');
}

/** Token dianggap sah bila 32 heksadesimal (longgar: 32–64 untuk kompatibilitas). */
export function isValidQrToken(token: string): boolean {
  return /^[0-9a-f]{32,64}$/.test(token);
}

/** URL tiket tamu (dipakai QR di kartu cetak). */
export function checkinTicketUrl(appUrl: string, token: string): string {
  const base = appUrl.replace(/\/+$/, '');
  return `${base}/tiket/${token}`;
}

export interface CheckinGuestLike {
  id: string;
  name: string;
  paxLimit: number;
  rsvpStatus: string;
  rsvpPax: number | null;
}

export type CheckinValidation =
  | { ok: true; pax: number }
  | { ok: false; code: 'sudah-checkin' | 'pax-tidak-valid'; message: string };

/**
 * Validasi sebelum mencatat kehadiran.
 * Jumlah orang default = jumlah yang dikonfirmasi RSVP (minimal 1), dibatasi
 * `paxLimit` tamu tersebut.
 */
export function validateCheckin(input: {
  guest: CheckinGuestLike;
  alreadyCheckedIn: boolean;
  pax?: number | null;
}): CheckinValidation {
  const { guest, alreadyCheckedIn } = input;
  if (alreadyCheckedIn) {
    return {
      ok: false,
      code: 'sudah-checkin',
      message: 'Tamu ini sudah tercatat hadir.',
    };
  }

  const suggested = Math.max(1, guest.rsvpPax ?? 1);
  const requested = input.pax ?? suggested;
  const limit = Math.max(1, guest.paxLimit);

  if (!Number.isFinite(requested) || requested < 1) {
    return { ok: false, code: 'pax-tidak-valid', message: 'Jumlah orang minimal 1.' };
  }
  if (requested > limit) {
    return {
      ok: false,
      code: 'pax-tidak-valid',
      message: `Jumlah orang melebihi batas tamu (${limit} orang).`,
    };
  }

  return { ok: true, pax: Math.trunc(requested) };
}

/** Nomor kedatangan berikutnya dari daftar yang sudah ada (1-based, tanpa celah). */
export function nextArrivalNo(existing: readonly { arrivalNo: number }[]): number {
  const highest = existing.reduce((max, item) => Math.max(max, item.arrivalNo), 0);
  return highest + 1;
}

export interface CheckinQueueItem {
  guestId: string;
  method: CheckinMethod;
  pax: number;
  at: string;
}

/**
 * Gabungkan antrean offline dengan data server.
 *
 * Aturan: satu tamu satu kehadiran. Item terlama dipertahankan (tamu datang
 * sekali), dan item tanpa tamu dikenal (`guestId` kosong) dibuang.
 */
export function dedupeCheckinQueue(
  serverGuestIds: readonly string[],
  queue: readonly CheckinQueueItem[],
): CheckinQueueItem[] {
  const seen = new Set(serverGuestIds);
  const result: CheckinQueueItem[] = [];
  for (const item of [...queue].sort((a, b) => a.at.localeCompare(b.at))) {
    if (!item.guestId || seen.has(item.guestId)) continue;
    seen.add(item.guestId);
    result.push(item);
  }
  return result;
}

/** PIN usher: 6 digit angka (mudah diketik di HP panitia, tetap 1 juta kombinasi). */
export function normalizeUsherPin(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 6);
}

export function isValidUsherPin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

/**
 * Hash PIN dengan garam tetap per undangan (bukan rahasia global) supaya dua
 * undangan dengan PIN sama tidak menghasilkan hash sama.
 */
export function hashUsherPin(invitationId: string, pin: string): string {
  return createHash('sha256').update(`${invitationId}:${pin}`).digest('hex');
}

export function verifyUsherPin(invitationId: string, pin: string, hash: string | null): boolean {
  if (!hash) return false;
  if (!isValidUsherPin(pin)) return false;
  return hashUsherPin(invitationId, pin) === hash;
}
