import { applyContentOverride } from '@/lib/content/merge';
import type { GuestDTO, Lang, PublicInvitationDTO } from '@/types/dto';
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
  /** Bahasa tampilan (bisa di-override per kelompok tamu). */
  lang: Lang;
  /** Visibilitas section (bisa di-override per kelompok tamu). */
  sectionVisible: Record<string, boolean>;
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
    const override = guest.contentOverride;
    return {
      invitation,
      content: applyContentOverride(invitation.content, override),
      // Versi per kelompok (Fase 16): bahasa + visibilitas section ikut berubah.
      lang: override.lang ?? invitation.lang,
      sectionVisible: { ...invitation.sectionVisible, ...(override.sectionVisible ?? {}) },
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
      lang: invitation.lang,
      sectionVisible: invitation.sectionVisible,
      guestName: to.slice(0, 120),
      isPersonal: false,
    };
  }

  return {
    invitation,
    content: invitation.content,
    lang: invitation.lang,
    sectionVisible: invitation.sectionVisible,
    isPersonal: false,
  };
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
