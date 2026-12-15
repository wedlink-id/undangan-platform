import { normalizePhone } from '@/lib/guests/phone';
import type { GuestDTO, InvitationDTO } from '@/types/dto';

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
  '{pria}',
  '{wanita}',
  '{tanggal}',
  '{lokasi}',
  '{link}',
  '{link_personal}',
] as const;

export type WaVariable = (typeof WA_VARIABLES)[number];

export function renderWaTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(
    /{(salutation|nama|couple|pria|wanita|tanggal|lokasi|link|link_personal)}/g,
    (match, key) => {
      const value = vars[key as string];
      return value ?? match;
    },
  );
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

/**
 * Variabel template untuk satu tamu. Nama variabel mengikuti docs/08 §10
 * ({salutation} {nama} {Pria} {Wanita} {tanggal} {lokasi} {link_personal}),
 * ditambah alias lama {couple} dan {link} yang sudah dipakai di UI.
 */
export function waTemplateVars(
  invitation: InvitationDTO,
  guest: GuestDTO,
  baseUrl: string,
): Record<string, string> {
  const bride = invitation.content.couple.bride.name;
  const groom = invitation.content.couple.groom.name;
  const link = guestLink(baseUrl, invitation.slug, guest.code);
  return {
    salutation: guest.salutation || 'Bapak/Ibu/Saudara/i',
    nama: guest.name,
    couple: `${bride} & ${groom}`,
    pria: groom,
    wanita: bride,
    tanggal: invitation.content.events[0]?.date ?? '',
    lokasi: invitation.content.events[0]?.venue ?? '',
    link,
    link_personal: link,
  };
}
