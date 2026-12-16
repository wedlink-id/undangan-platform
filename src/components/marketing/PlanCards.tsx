'use client';

import { TrackedLink } from '@/components/analytics/TrackedLink';
import { useState } from 'react';
import { getTranslator } from '@/lib/i18n';
import {
  formatRupiah,
  planPricing,
  RECOMMENDED_TIER,
  TIER_LABEL,
} from '@/lib/marketing/plan-matrix';
import { planFeatureCount, planFeatureLines, planHighlights } from '@/lib/marketing/plan-features';
import { cn } from '@/lib/utils';
import { Modal } from '@/components/marketing/Modal';
import type { PlanRecord } from '@/types/dto';

const t = getTranslator('id');

/**
 * Empat kartu paket (docs/14 §2.10 & §3). Harga, harga coret, dan "hemat X%"
 * dihitung dari data `plans`, bukan ditulis manual. Tombol "Lihat semua fitur"
 * membuka modal berisi seluruh fitur paket tersebut.
 */
export function PlanCards({
  plans,
  showAllFeatures = true,
  className,
}: {
  plans: PlanRecord[];
  showAllFeatures?: boolean;
  className?: string;
}) {
  const [openPlanId, setOpenPlanId] = useState<string | null>(null);
  const openPlan = plans.find((plan) => plan.id === openPlanId) ?? null;

  return (
    <div
      data-testid="plan-grid"
      className={cn('grid gap-3 sm:grid-cols-2 lg:grid-cols-4', className)}
    >
      {plans.map((plan) => {
        const pricing = planPricing(plan);
        const recommended = plan.tier === RECOMMENDED_TIER;
        const highlights = planHighlights(plan);

        return (
          <article
            key={plan.id}
            data-testid={`plan-${plan.tier}`}
            className={cn(
              'flex flex-col rounded-[24px] border border-black/5 bg-white p-4',
              recommended && 'plan-recommended',
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-muted text-[0.58rem] font-semibold tracking-[0.18em] uppercase">
                {TIER_LABEL[plan.tier]}
              </p>
              {recommended ? (
                <span className="bg-primary/10 rounded-full px-2 py-0.5 text-[0.5rem] font-semibold tracking-wide text-[#be123c] uppercase">
                  {t('site.pricing.recommended')}
                </span>
              ) : null}
            </div>

            <p className="font-display mt-1.5 text-2xl leading-none">
              {formatRupiah(pricing.price)}
            </p>
            <p className="text-muted mt-0.5 text-[0.6rem]">{t('site.pricing.perInvitation')}</p>

            <div className="mt-1 flex min-h-5 flex-wrap items-center gap-1.5">
              {pricing.priceBefore ? (
                <span className="text-muted text-[0.7rem] line-through">
                  {formatRupiah(pricing.priceBefore)}
                </span>
              ) : null}
              {pricing.discountPercent ? (
                <span
                  data-testid={`plan-${plan.tier}-discount`}
                  className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[0.55rem] font-semibold text-emerald-700"
                >
                  {t('site.pricing.saving', { percent: pricing.discountPercent })}
                </span>
              ) : null}
            </div>

            <ul className="text-muted mt-3 flex-1 space-y-1 text-[0.7rem]">
              {highlights.map((line) => (
                <li key={line} className="flex gap-1.5">
                  <span aria-hidden="true" className="text-emerald-600">
                    ✓
                  </span>
                  {line}
                </li>
              ))}
            </ul>

            {showAllFeatures ? (
              <button
                type="button"
                onClick={() => setOpenPlanId(plan.id)}
                data-testid={`plan-${plan.tier}-all-features`}
                className="mt-2 inline-flex min-h-11 items-center self-start text-[0.68rem] font-semibold text-[#e11d48] underline underline-offset-4"
              >
                {t('site.pricing.allFeatures', { count: planFeatureCount(plan) })}
              </button>
            ) : null}

            <TrackedLink
              event="create_invitation_click"
              eventProps={{ from: 'plan-' + plan.tier }}
              href="/configuration/new"
              data-testid={`plan-${plan.tier}-cta`}
              className="mt-2.5 rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-center text-[0.72rem] font-semibold text-white"
            >
              Pilih {TIER_LABEL[plan.tier]}
            </TrackedLink>
          </article>
        );
      })}

      <Modal
        open={openPlan !== null}
        onClose={() => setOpenPlanId(null)}
        testId="plan-features-modal"
        title={
          openPlan
            ? `${t('site.pricing.allFeaturesTitle')} — ${TIER_LABEL[openPlan.tier]}`
            : t('site.pricing.allFeaturesTitle')
        }
        description={
          openPlan
            ? `${formatRupiah(planPricing(openPlan).price)} ${t('site.pricing.perInvitation')}`
            : undefined
        }
      >
        {openPlan ? (
          <ul className="space-y-1.5 text-sm" data-testid="plan-features-list">
            {planFeatureLines(openPlan).map((line) => (
              <li key={line} className="flex gap-2">
                <span aria-hidden="true" className="text-emerald-600">
                  ✓
                </span>
                {line}
              </li>
            ))}
          </ul>
        ) : null}
      </Modal>
    </div>
  );
}
