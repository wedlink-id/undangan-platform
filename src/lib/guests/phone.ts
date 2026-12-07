/** Normalisasi nomor Indonesia: 08xx / +62 / 62 / spasi → 62xxxxxxxxx. */
export function normalizePhone(raw: string | null | undefined): string {
  if (!raw) return '';
  let digits = raw.replace(/[^0-9+]/g, '');
  digits = digits.replace(/^\+/, '');
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function isValidPhone(raw: string | null | undefined): boolean {
  const normalized = normalizePhone(raw);
  return /^62[0-9]{8,13}$/.test(normalized);
}

/** Nomor untuk ditampilkan: 62812… → 0812… */
export function displayPhone(raw: string | null | undefined): string {
  const normalized = normalizePhone(raw);
  return normalized.startsWith('62') ? `0${normalized.slice(2)}` : normalized;
}
