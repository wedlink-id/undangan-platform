/**
 * Teks kuota tamu per paket. Nilai 0 berarti paket tidak menyertakan link nama
 * tamu (docs/13 §1), bukan "0 tamu" yang membingungkan.
 */
export function guestQuotaLabel(limit: number | null): string {
  if (limit === null) return 'tanpa batas';
  if (limit === 0) return 'tanpa link nama tamu';
  return String(limit);
}
