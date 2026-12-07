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
