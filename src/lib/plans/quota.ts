import type { PlanTier } from '@/types/dto';

/**
 * Kuota galeri default per paket — hanya untuk TAMPILAN (hint di UI).
 * Penegakan sebenarnya memakai `plans.gallery_limit` dari database
 * (lihat `features/invitations/gallery-actions.ts`).
 */
export const GALLERY_QUOTA_PREVIEW: Record<PlanTier, number> = {
  basic: 2,
  premium: 10,
  eksklusif: 20,
  luxury: 20,
};

export function galleryQuotaForPlan(tier: PlanTier): number {
  return GALLERY_QUOTA_PREVIEW[tier];
}
