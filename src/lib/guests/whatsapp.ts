import { normalizePhone } from '@/lib/guests/phone';

/** Template WhatsApp default (docs/08 §10). Bisa diedit pemilik undangan. */
export const DEFAULT_WA_TEMPLATE = `Halo {salutation} {nama} 👋

Dengan penuh sukacita kami mengundang Anda ke pernikahan
*{couple}*
📅 {tanggal}
📍 {lokasi}

Buka undangan digital kami di sini:
{link}

Mohon konfirmasi kehadiran melalui undangan tersebut. Terima kasih 🤍`;

export const WA_VARIABLES = [
  '{salutation}',
  '{nama}',
  '{couple}',
  '{tanggal}',
  '{lokasi}',
  '{link}',
] as const;

export type WaVariable = (typeof WA_VARIABLES)[number];

export function renderWaTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/{(salutation|nama|couple|tanggal|lokasi|link)}/g, (match, key) => {
    const value = vars[key as string];
    return value ?? match;
  });
}

export function buildWaLink(phone: string | null | undefined, message: string): string | null {
  const normalized = normalizePhone(phone);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

/** Link personal tamu (dipakai juga untuk template). */
export function guestLink(baseUrl: string, slug: string, code: string): string {
  return `${baseUrl.replace(/\/$/, '')}/${slug}/${code}`;
}
