import { unstable_cache } from 'next/cache';
import { getRepositories } from '@/lib/repositories';
import type { PublicInvitationDTO } from '@/types/dto';

/**
 * Data undangan publik di-cache 60 detik (ISR-like) supaya render cepat dan
 * tidak menembak database setiap request. Data dinamis (ucapan, RSVP) tetap
 * segar karena dibaca lewat server action terpisah.
 *
 * Cache hanya berisi undangan (bukan data tamu) agar tidak ada kebocoran
 * nama tamu antar-request.
 */
export const getCachedPublicInvitation = unstable_cache(
  async (slug: string): Promise<PublicInvitationDTO | null> => {
    try {
      return await getRepositories().invitations.getPublic(slug);
    } catch {
      return null;
    }
  },
  ['ud-public-invitation'],
  { revalidate: 60, tags: ['public-invitation'] },
);

/**
 * Undangan untuk pengunjung yang membawa kode tamu (mis. `/slug/abc123`).
 *
 * Sengaja TIDAK di-cache: hasilnya bergantung pada kode, dan undangan privat
 * tidak boleh ikut tersimpan di cache halaman umum (bisa bocor antar request).
 */
export async function getPublicInvitationByCode(
  slug: string,
  code?: string | null,
): Promise<PublicInvitationDTO | null> {
  try {
    return await getRepositories().invitations.getPublic(slug, code ?? null);
  } catch {
    return null;
  }
}

/** Status privasi (tanpa isi) untuk memilih halaman netral vs 404. */
export async function getPublicInvitationState(
  slug: string,
): Promise<{ found: boolean; isPrivate: boolean }> {
  try {
    return await getRepositories().invitations.getPublicState(slug);
  } catch {
    return { found: false, isPrivate: false };
  }
}

/**
 * Domain kustom aktif untuk sebuah slug (Fase 18). Tidak di-cache: perubahan
 * status domain harus langsung terasa di canonical/OG.
 */
export async function getPublicCustomDomain(slug: string): Promise<string | null> {
  try {
    return await getRepositories().invitations.getPublicDomain(slug);
  } catch {
    return null;
  }
}

/** Slug undangan dari host domain kustom (null bila host tak dikenal). */
export async function getSlugByHost(host: string): Promise<string | null> {
  try {
    return await getRepositories().invitations.getSlugByDomain(host);
  } catch {
    return null;
  }
}
