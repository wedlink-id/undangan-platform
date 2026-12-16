'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { formatRupiah } from '@/lib/marketing/plan-matrix';
import { estimateCost, PLAN_TIER_LABEL, type CostAddon } from '@/lib/marketing/cost-estimate';
import type { PlanRecord } from '@/types/dto';

/**
 * Kalkulator biaya pembeli (docs/22 §2, Fase 26C).
 *
 * Semua angka berasal dari konfigurasi: harga paket dari tabel `plans`, biaya
 * admin dari `PAYMENT_SETTINGS`, harga add-on dari environment. Add-on yang
 * harganya belum ditetapkan tampil “harga menyusul” dan tidak dijumlahkan.
 */
export function CostCalculator({
  plans,
  addons,
  adminFee,
}: {
  plans: PlanRecord[];
  addons: CostAddon[];
  adminFee: number;
}) {
  const pricedPlans = plans.filter((plan) => plan.isActive && plan.price > 0);
  const [tier, setTier] = useState(pricedPlans[0]?.tier ?? plans[0]?.tier ?? 'basic');
  const [selected, setSelected] = useState<string[]>([]);

  const plan = pricedPlans.find((item) => item.tier === tier) ?? pricedPlans[0];
  const breakdown = useMemo(
    () =>
      estimateCost({
        planPrice: plan?.price ?? 0,
        selectedAddonIds: selected,
        addons,
        adminFee,
      }),
    [plan?.price, selected, addons, adminFee],
  );

  if (!plan) return null;

  const toggleAddon = (id: string, disabled: boolean) => {
    if (disabled) return;
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  return (
    <div
      className="grid gap-3 rounded-[24px] border border-black/5 bg-white p-4 sm:grid-cols-[1.05fr_0.95fr]"
      data-testid="cost-calculator"
    >
      <form className="space-y-4" onSubmit={(event) => event.preventDefault()}>
        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold">1. Pilih paket</legend>
          <div className="flex flex-wrap gap-2">
            {pricedPlans.map((item) => (
              <label
                key={item.tier}
                className={`cursor-pointer rounded-xl border px-3 py-2 text-xs transition-colors ${
                  item.tier === plan.tier
                    ? 'border-primary bg-primary/10 font-semibold text-[#be123c]'
                    : 'border-black/10 hover:border-black/25'
                }`}
              >
                <input
                  type="radio"
                  name="cost-plan"
                  className="sr-only"
                  value={item.tier}
                  data-testid={`cost-plan-${item.tier}`}
                  checked={item.tier === plan.tier}
                  onChange={() => setTier(item.tier)}
                />
                {PLAN_TIER_LABEL[item.tier]}
                <span className="ml-1 text-[#6b5a60]">{formatRupiah(item.price)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold">2. Add-on (opsional)</legend>
          <ul className="space-y-2">
            {addons.map((addon) => {
              const unavailable = addon.price === null;
              return (
                <li key={addon.id}>
                  <label
                    className={`flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 text-[0.72rem] ${
                      unavailable
                        ? 'cursor-not-allowed border-dashed border-black/10 opacity-70'
                        : 'border-black/10 hover:border-black/25'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      data-testid={`cost-addon-${addon.id}`}
                      checked={selected.includes(addon.id)}
                      disabled={unavailable}
                      onChange={() => toggleAddon(addon.id, unavailable)}
                    />
                    <span className="space-y-0.5">
                      <span className="block font-semibold">
                        {addon.label}
                        <span className="text-muted ml-1 font-normal">
                          {unavailable ? 'harga menyusul' : formatRupiah(addon.price ?? 0)}
                        </span>
                      </span>
                      <span className="text-muted block leading-snug">{addon.description}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      </form>

      <div className="rounded-[20px] border border-black/5 bg-[#fffcfc] p-3">
        <p className="text-[0.62rem] font-semibold tracking-[0.18em] uppercase">Rincian biaya</p>
        <dl className="mt-2 space-y-1.5 text-[0.72rem]">
          <div className="flex items-baseline justify-between gap-2">
            <dt>Paket {PLAN_TIER_LABEL[plan.tier]}</dt>
            <dd data-testid="cost-plan-line">{formatRupiah(breakdown.planPrice)}</dd>
          </div>
          {breakdown.addonLines.map((line) => (
            <div key={line.id} className="flex items-baseline justify-between gap-2">
              <dt>{line.label}</dt>
              <dd data-testid={`cost-line-${line.id}`}>{formatRupiah(line.amount)}</dd>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-2">
            <dt>
              Biaya admin
              <span className="text-muted block text-[0.62rem] leading-snug">
                transfer manual maupun pembayaran otomatis
              </span>
            </dt>
            <dd data-testid="cost-admin">{formatRupiah(breakdown.adminFee)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-2 border-t border-black/10 pt-2 text-sm font-semibold">
            <dt>Total sekali bayar</dt>
            <dd data-testid="cost-total">{formatRupiah(breakdown.total)}</dd>
          </div>
        </dl>

        {breakdown.unavailableAddonIds.length > 0 ? (
          <p className="text-muted mt-2 text-[0.62rem] leading-snug" data-testid="cost-unavailable">
            Sebagian add-on belum punya harga resmi, jadi tidak dijumlahkan di sini.
          </p>
        ) : null}

        <p className="text-muted mt-2 text-[0.62rem] leading-snug">
          Harga paket dibaca dari daftar paket platform. Add-on ditagih terpisah saat produknya
          aktif — belum ada yang ditagih sekarang.
        </p>

        <Link
          href="/pricelist"
          className="text-primary mt-3 inline-block text-[0.7rem] font-semibold underline underline-offset-4"
        >
          Bandingkan fitur semua paket →
        </Link>
      </div>
    </div>
  );
}
