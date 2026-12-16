import { getAdminRepositories } from '@/lib/repositories/server';
import { RepositoryError } from '@/lib/repositories/types';
import {
  levelForActiveCount,
  modalPrice,
  monthsActiveSince,
  rewardPoints,
  rewardTierForMonths,
} from '@/lib/vendor/config';
import type { RepoActor, VendorActivationDTO } from '@/types/dto';

export interface SettlementResult {
  /** Vendor tidak punya profil usaha → tidak ada yang perlu dicatat. */
  skipped?: boolean;
  alreadyApplied: boolean;
  activation?: VendorActivationDTO | null;
  awardPoints?: number;
  levelAfter?: string;
}

/**
 * Efek setelah undangan vendor benar-benar aktif (docs/17 §6 langkah 3).
 *
 * Dipanggil dari **satu tempat yang sama** untuk aktivasi manual (admin
 * menyetujui order) maupun otomatis (webhook Midtrans). Idempoten: satu
 * undangan hanya menambah `active_invitations`, level, dan poin sekali —
 * penjagaannya ada di `recordActivation` (unik per undangan) dan
 * `point_ledger` (unik per undangan/order + alasan).
 *
 * Memakai repository service role karena ini pembukuan sistem: RLS
 * `point_ledger` hanya mengizinkan vendor memotong poin (delta negatif),
 * sedangkan poin reward ditambahkan oleh sistem setelah aktivasi sah.
 */
export async function settleVendorActivation(input: {
  vendorId: string;
  invitationId: string;
  orderId?: string | null;
  /** Nilai aktivasi sebagai dasar poin (default: modal paket setelah diskon). */
  basis?: number;
}): Promise<SettlementResult> {
  const actor: RepoActor = { id: input.vendorId, role: 'reseller' };
  const repositories = await getAdminRepositories();

  const vendor = await repositories.vendors.getOwn(actor).catch(() => null);
  if (!vendor) return { skipped: true, alreadyApplied: false };

  const [levels, tiers, invitation] = await Promise.all([
    repositories.vendors.getLevels().catch(() => []),
    repositories.vendors.getRewardTiers().catch(() => []),
    repositories.invitations.get(actor, input.invitationId).catch(() => null),
  ]);
  if (!invitation) return { skipped: true, alreadyApplied: false };

  const plan = await repositories.plans.get(invitation.plan).catch(() => null);
  const levelBefore = levelForActiveCount(vendor.activeInvitations, levels);
  const levelAfter = levelForActiveCount(vendor.activeInvitations + 1, levels);
  const months = monthsActiveSince(vendor.createdAt);
  const tier = rewardTierForMonths(months, tiers);

  const discount = levelBefore.discountPct;
  const modal = plan ? modalPrice(plan.price, discount) : 0;
  const basis = typeof input.basis === 'number' && input.basis > 0 ? input.basis : modal;
  const awardPoints = rewardPoints(basis, tier.rewardPct);

  let recorded: { alreadyApplied: boolean; activation: VendorActivationDTO | null };
  try {
    recorded = await repositories.vendors.recordActivation(actor, {
      invitationId: input.invitationId,
      orderId: input.orderId ?? null,
      plan: invitation.plan,
      basis,
      discountPct: discount,
      pointsUsed: 0,
      awardPoints,
      levelBefore: levelBefore.level,
      levelAfter: levelAfter.level,
    });
  } catch (error) {
    if (error instanceof RepositoryError) return { alreadyApplied: false };
    throw error;
  }

  if (recorded.alreadyApplied) {
    return { alreadyApplied: true, activation: recorded.activation };
  }

  if (awardPoints > 0) {
    // Idempoten lewat point_ledger (vendor + undangan + alasan).
    await repositories.vendors
      .addPoints(actor, {
        delta: awardPoints,
        reason: 'activation',
        invitationId: input.invitationId,
        orderId: input.orderId ?? null,
        note: `Reward ${tier.label} (${tier.rewardPct}%)`,
      })
      .catch(() => null);
  }

  return {
    alreadyApplied: false,
    activation: recorded.activation,
    awardPoints,
    levelAfter: levelAfter.level,
  };
}
