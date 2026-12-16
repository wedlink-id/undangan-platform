'use client';

import { useState, useTransition } from 'react';
import { setVendorPriceAction } from '@/features/vendor/actions';
import { formatRupiah } from '@/lib/payments/pricing';

/** Atur harga jual per paket; modal platform (setelah diskon level) ditampilkan. */
export function VendorPriceForm({
  plans,
  prices,
  discountPct,
}: {
  plans: Array<{ tier: 'basic' | 'premium' | 'eksklusif' | 'luxury'; name: string; price: number }>;
  prices: Array<{ plan: string; sellPrice: number }>;
  discountPct: number;
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      plans.map((plan) => {
        const existing = prices.find((price) => price.plan === plan.tier);
        return [plan.tier, String(existing?.sellPrice ?? Math.round(plan.price * 1.4))];
      }),
    ),
  );
  const [status, setStatus] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const save = (tier: string): void => {
    setStatus(null);
    startTransition(async () => {
      const result = await setVendorPriceAction({ plan: tier, sellPrice: values[tier] });
      setStatus(result.message);
    });
  };

  return (
    <div className="space-y-3">
      {plans.map((plan) => {
        const modal = Math.round(plan.price * (1 - discountPct / 100));
        return (
          <div
            key={plan.tier}
            data-testid={`vendor-price-${plan.tier}`}
            className="rounded-card border border-black/5 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg">{plan.name}</h3>
              <p className="text-muted text-[0.68rem]">
                Modal Anda: {formatRupiah(modal)} (setelah diskon {discountPct}%)
              </p>
            </div>
            <div className="mt-2 flex flex-wrap items-end gap-2">
              <label className="text-[0.68rem] font-semibold">
                Harga jual ke klien
                <input
                  value={values[plan.tier] ?? ''}
                  inputMode="numeric"
                  onChange={(event) =>
                    setValues((current) => ({ ...current, [plan.tier]: event.target.value }))
                  }
                  data-testid={`vendor-price-input-${plan.tier}`}
                  className="mt-1 min-h-11 w-40 rounded-xl border border-black/10 px-3 py-2 text-sm"
                />
              </label>
              <button
                type="button"
                disabled={pending}
                onClick={() => save(plan.tier)}
                data-testid={`vendor-price-save-${plan.tier}`}
                className="inline-flex min-h-11 items-center rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
              >
                Simpan
              </button>
            </div>
          </div>
        );
      })}
      {status ? (
        <p role="status" data-testid="vendor-price-status" className="text-xs text-emerald-600">
          {status}
        </p>
      ) : null}
    </div>
  );
}
