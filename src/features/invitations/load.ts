import { cache } from 'react';
import { requireSession, type SessionUser } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import type { GuestDTO, InvitationDTO, RepoActor } from '@/types/dto';

/**
 * Memuat undangan untuk dashboard dengan pengecekan tenant di server
 * (mock: `RepoActor`; Supabase: RLS). Hasil di-cache per request supaya
 * layout dan page tidak menembak repository dua kali.
 */
export interface DashboardInvitation {
  session: SessionUser;
  invitation: InvitationDTO | null;
}

export const loadInvitationForDashboard = cache(
  async (invitationId: string): Promise<DashboardInvitation> => {
    const session = await requireSession(`/configuration/${invitationId}`);
    const invitation = await (
      await getUserRepositories()
    ).invitations.get({ id: session.id, role: session.role }, invitationId);
    return { session, invitation };
  },
);

export interface InvitationStats {
  attendingGuests: number;
  attendingPax: number;
  pendingGuests: number;
  guests: number;
  wishes: number;
  pendingWishes: number;
  gifts: number;
  giftEnabled: boolean;
  versions: number;
}

/** Statistik ringkas untuk 4 kartu Dasbor (docs/01 "Temuan"). */
export async function loadInvitationStats(
  invitation: InvitationDTO,
  actor: RepoActor,
): Promise<InvitationStats> {
  const repositories = await getUserRepositories();
  const [guests, wishes, plan] = await Promise.all([
    repositories.guests.list(actor, invitation.id).catch((): GuestDTO[] => []),
    repositories.wishes.listAll(actor, invitation.id).catch(() => []),
    repositories.plans.get(invitation.plan).catch(() => null),
  ]);

  const attending = guests.filter((guest) => guest.rsvpStatus === 'hadir');
  const groupIds = new Set(guests.map((guest) => guest.groupId).filter(Boolean));
  const giftAccounts =
    invitation.content.gift.banks.length + invitation.content.gift.ewallets.length;

  return {
    attendingGuests: attending.length,
    attendingPax: attending.reduce((total, guest) => total + (guest.rsvpPax ?? 1), 0),
    pendingGuests: guests.filter((guest) => guest.rsvpStatus === 'pending').length,
    guests: guests.length,
    wishes: wishes.length,
    pendingWishes: wishes.filter((wish) => !wish.isApproved).length,
    gifts: giftAccounts,
    giftEnabled: plan?.features.gift === true,
    versions: groupIds.size,
  };
}
