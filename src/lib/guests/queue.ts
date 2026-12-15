import type { GuestDTO, WaStatus } from '@/types/dto';

/**
 * Logika murni antrean kirim WhatsApp manual (Q2 / Fase 16 T5).
 *
 * Alur: pilih tamu di Daftar Tamu → antrean menampilkan satu tamu pada satu
 * waktu → pemilik menekan "Buka WhatsApp" (wa.me) → status tamu ditandai
 * `terkirim` di database. Tamu tanpa nomor atau yang sudah `terkirim` tidak
 * pernah masuk antrean, sehingga kiriman ganda tidak mungkin terjadi dari UI.
 */

export const WA_STATUS_LABEL: Record<WaStatus, string> = {
  belum: 'Belum dikirim',
  terkirim: 'Sudah dikirim',
  tidak_terkirim: 'Tidak terkirim',
};

/** Tamu bisa dikirimi WA hanya bila punya nomor dan belum ditandai terkirim. */
export function isWaSendable(guest: Pick<GuestDTO, 'phone' | 'waStatus'>): boolean {
  return Boolean(guest.phone && guest.phone.trim() !== '') && guest.waStatus !== 'terkirim';
}

export interface WaQueueOptions {
  /** Batasi antrean ke tamu yang dipilih (id). Kosong/null = semua tamu. */
  ids?: readonly string[] | null;
  /** Id yang baru saja ditandai pada sesi ini (optimistis, sebelum refresh). */
  excludeIds?: Iterable<string>;
}

/**
 * Antrean kirim: hanya tamu dengan nomor, belum `terkirim`, dan (bila `ids`
 * diisi) termasuk pilihan pengguna. Urutan mengikuti daftar asal.
 */
export function buildWaQueue(guests: GuestDTO[], options: WaQueueOptions = {}): GuestDTO[] {
  const ids = options.ids && options.ids.length > 0 ? new Set(options.ids) : null;
  const excluded = new Set(options.excludeIds ?? []);
  return guests.filter(
    (guest) => isWaSendable(guest) && (!ids || ids.has(guest.id)) && !excluded.has(guest.id),
  );
}

export interface WaQueueStats {
  terkirim: number;
  belum: number;
  tidakTerkirim: number;
  tanpaNomor: number;
}

export function waQueueStats(guests: GuestDTO[]): WaQueueStats {
  const stats: WaQueueStats = { terkirim: 0, belum: 0, tidakTerkirim: 0, tanpaNomor: 0 };
  for (const guest of guests) {
    if (!guest.phone || guest.phone.trim() === '') {
      stats.tanpaNomor += 1;
      continue;
    }
    if (guest.waStatus === 'terkirim') stats.terkirim += 1;
    else if (guest.waStatus === 'tidak_terkirim') stats.tidakTerkirim += 1;
    else stats.belum += 1;
  }
  return stats;
}

/** Pilihan filter pada daftar status kirim ("semua" = tanpa filter). */
export type WaStatusFilter = WaStatus | 'semua';

export const WA_STATUS_FILTERS: ReadonlyArray<{ key: WaStatusFilter; label: string }> = [
  { key: 'semua', label: 'Semua' },
  { key: 'belum', label: 'Belum dikirim' },
  { key: 'terkirim', label: 'Sudah dikirim' },
  { key: 'tidak_terkirim', label: 'Tidak terkirim' },
];

/** Saring daftar status kirim; tamu tanpa nomor selalu ikut di "semua". */
export function filterByWaStatus(guests: GuestDTO[], filter: WaStatusFilter): GuestDTO[] {
  if (filter === 'semua') return guests;
  return guests.filter((guest) => guest.waStatus === filter);
}

/** Label posisi antrean, mis. "Tamu 2 dari 5". */
export function queuePosition(index: number, total: number): string {
  if (total <= 0) return 'Antrean kosong';
  const safe = Math.min(Math.max(index, 0), total - 1);
  return `Tamu ${safe + 1} dari ${total}`;
}
