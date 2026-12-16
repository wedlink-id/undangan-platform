import Link from 'next/link';
import { VENDOR_TEASER } from '@/lib/marketing/copy';
import { formatRupiah } from '@/lib/marketing/plan-matrix';
import { PLAN_TIER_LABEL } from '@/lib/marketing/cost-estimate';
import {
  FALLBACK_LEVELS,
  FALLBACK_REWARDS,
  levelForActiveCount,
  type LevelConfig,
  type RewardConfig,
} from '@/lib/vendor/config';
import { vendorProfit } from '@/lib/vendor/profit';
import { Reveal } from '@/components/marketing/Reveal';
import { SectionHeading } from '@/components/marketing/ui';
import type { PlanRecord } from '@/types/dto';

/**
 * Cuplikan program vendor di beranda (docs/22 §2, docs/17).
 *
 * Angka dihitung dari harga paket di tabel `plans` + konfigurasi level/reward
 * yang dikelola super admin (bukan hardcode). Tidak ada pendapatan yang
 * dijanjikan: semua diberi label “contoh” dan simulator lengkapnya ada di
 * `/vendor`.
 */
export function VendorTeaser({
  plans,
  levels = FALLBACK_LEVELS,
  tiers = FALLBACK_REWARDS,
}: {
  plans: PlanRecord[];
  levels?: readonly LevelConfig[];
  tiers?: readonly RewardConfig[];
}) {
  const priced = plans.filter((plan) => plan.isActive && plan.price > 0);
  const plan = priced.find((item) => item.tier === 'premium') ?? priced[0];
  if (!plan) return null;

  const sellPrice = Math.round(plan.price * 1.5);
  const entry = levelForActiveCount(0, levels);
  const entryLevel = entry.discountPct;
  const result = vendorProfit({
    planPrice: plan.price,
    sellPrice,
    clientsPerMonth: 10,
    adminFee: 0,
    paymentMode: 'manual',
    levels,
    tiers,
  });

  return (
    <section aria-labelledby="vendor-teaser-title" className="px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <Reveal>
          <SectionHeading
            id="vendor-teaser-title"
            eyebrow={VENDOR_TEASER.eyebrow}
            title={VENDOR_TEASER.title}
            accent={VENDOR_TEASER.titleAccent}
            lead={VENDOR_TEASER.lead}
          />
        </Reveal>

        <Reveal delay={60} className="mt-4">
          <div
            className="grid gap-3 rounded-[24px] border border-black/5 bg-white p-4 sm:grid-cols-[1.1fr_0.9fr]"
            data-testid="vendor-teaser"
          >
            <dl className="grid grid-cols-2 gap-2 text-[0.72rem]">
              <div>
                <dt className="text-muted">Modal di level {entry.label}</dt>
                <dd className="font-display text-lg" data-testid="vendor-modal">
                  {formatRupiah(result.modalPerInvitation)}
                </dd>
                <dd className="text-muted text-[0.62rem]">
                  paket {PLAN_TIER_LABEL[plan.tier]}, diskon {entryLevel}%
                </dd>
              </div>
              <div>
                <dt className="text-muted">Contoh harga jual</dt>
                <dd className="font-display text-lg" data-testid="vendor-sell">
                  {formatRupiah(sellPrice)}
                </dd>
                <dd className="text-muted text-[0.62rem]">Anda tentukan sendiri</dd>
              </div>
              <div>
                <dt className="text-muted">Untung per undangan</dt>
                <dd className="font-display text-lg" data-testid="vendor-profit">
                  {formatRupiah(result.profitPerInvitation)}
                </dd>
                <dd className="text-muted text-[0.62rem]">margin {result.marginPct}%</dd>
              </div>
              <div>
                <dt className="text-muted">Contoh 10 klien/bulan</dt>
                <dd className="font-display text-lg" data-testid="vendor-month">
                  {formatRupiah(result.month1)}
                </dd>
                <dd className="text-muted text-[0.62rem]">sebelum biaya promosi Anda</dd>
              </div>
            </dl>

            <div className="flex flex-col justify-between gap-2 rounded-[18px] bg-[#fffcfc] p-3">
              <p className="text-[0.66rem] leading-snug">{VENDOR_TEASER.note}</p>
              <Link
                href="/vendor"
                data-testid="vendor-teaser-cta"
                className="text-primary text-[0.72rem] font-semibold underline underline-offset-4"
              >
                {VENDOR_TEASER.cta} →
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
