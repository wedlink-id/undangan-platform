/**
 * Aturan antrean offline yang dipakai **klien maupun server** — tanpa impor
 * Node, supaya aman masuk bundel browser.
 *
 * `lib/checkin/logic.ts` memakai `node:crypto` (hash PIN, token QR), jadi
 * fungsi murni ini dipisah dan di-re-export dari sana agar pemanggil lama tidak
 * berubah.
 */

export type CheckinMethod = 'qr' | 'cari' | 'manual';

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
