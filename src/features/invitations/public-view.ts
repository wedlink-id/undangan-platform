import { applyContentOverride } from '@/lib/content/merge';
import type { GuestDTO, PublicInvitationDTO } from '@/types/dto';
import type { InvitationContent } from '@/types/section-data';

/**
 * Aturan halaman publik (docs/05 "Link personal"):
 * - kode tamu valid → nama tamu + `content_override` grupnya diterapkan,
 * - kode salah/kosong → undangan umum tanpa nama (bukan 404),
 * - `?to=Nama` → hanya sapaan nama, tanpa data tamu (tanpa RSVP personal).
 */

export interface PublicInvitationView {
  invitation: PublicInvitationDTO;
  content: InvitationContent;
  guest?: GuestDTO;
  guestName?: string;
  isPersonal: boolean;
}

export function resolvePublicInvitationView(params: {
  invitation: PublicInvitationDTO;
  guest: GuestDTO | null;
  toParam?: string | null;
}): PublicInvitationView {
  const { invitation, guest, toParam } = params;

  if (guest) {
    return {
      invitation,
      content: applyContentOverride(invitation.content, guest.contentOverride),
      guest,
      guestName: guest.name,
      isPersonal: true,
    };
  }

  const to = toParam?.trim();
  if (to) {
    return {
      invitation,
      content: invitation.content,
      guestName: to.slice(0, 120),
      isPersonal: false,
    };
  }

  return { invitation, content: invitation.content, isPersonal: false };
}

/** Kode tamu dinormalisasi sebelum lookup (sama seperti RPC di database). */
export function normalizeGuestCode(code: string | undefined | null): string | undefined {
  if (!code) return undefined;
  const normalized = decodeURIComponent(code).trim().toLowerCase();
  return normalized.length >= 4 && normalized.length <= 64 ? normalized : undefined;
}

/** Jangan catat kunjungan saat pratinjau atau saat pemilik/reseller membuka. */
export function shouldTrackOpen(params: { isPreview: boolean; isOwner: boolean }): boolean {
  return !params.isPreview && !params.isOwner;
}
