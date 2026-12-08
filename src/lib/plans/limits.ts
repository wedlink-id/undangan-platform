import type { PlanFeatures, PlanRecord } from '@/types/dto';

/**
 * Batas paket (docs/01 §2, Q9). Dipakai di server action + UI gating.
 * Nilai kuota berasal dari tabel `plans` (bukan hardcode di komponen).
 */

export type LimitCode = 'guest_limit' | 'gallery_limit';

export type LimitResult =
  | { ok: true; remaining: number | null }
  | { ok: false; code: LimitCode; message: string; limit: number };

function remainingOf(limit: number | null, currentCount: number): number | null {
  return limit === null ? null : Math.max(0, limit - currentCount);
}

export function checkGuestLimit(
  plan: Pick<PlanRecord, 'guestLimit' | 'name'>,
  currentCount: number,
  adding = 1,
): LimitResult {
  if (plan.guestLimit === null) return { ok: true, remaining: null };
  if (currentCount + adding > plan.guestLimit) {
    return {
      ok: false,
      code: 'guest_limit',
      limit: plan.guestLimit,
      // guestLimit 0 = paket tanpa link nama tamu (docs/13 §1).
      message:
        plan.guestLimit === 0
          ? `Paket ${plan.name} tidak termasuk link nama tamu. Upgrade ke Premium untuk menambahkan tamu.`
          : `Paket ${plan.name} membatasi ${plan.guestLimit} tamu. Upgrade paket untuk menambah tamu lagi.`,
    };
  }
  return { ok: true, remaining: remainingOf(plan.guestLimit, currentCount + adding) };
}

export function checkGalleryLimit(
  plan: Pick<PlanRecord, 'galleryLimit' | 'name'>,
  currentCount: number,
  adding = 1,
): LimitResult {
  if (currentCount + adding > plan.galleryLimit) {
    return {
      ok: false,
      code: 'gallery_limit',
      limit: plan.galleryLimit,
      message: `Paket ${plan.name} membatasi ${plan.galleryLimit} foto galeri.`,
    };
  }
  return { ok: true, remaining: remainingOf(plan.galleryLimit, currentCount + adding) };
}

/** Gating fitur per paket — satu sumber kebenaran untuk ikon kunci di dashboard. */
export function planAllowsFeature(
  plan: Pick<PlanRecord, 'features'>,
  feature: keyof PlanFeatures,
): boolean {
  return plan.features[feature] === true;
}
