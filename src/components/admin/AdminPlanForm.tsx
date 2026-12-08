'use client';

import { useState, useTransition } from 'react';
import { updatePlanAction } from '@/features/admin/actions';
import { formatRupiah } from '@/lib/payments/pricing';
import { getTranslator } from '@/lib/i18n';
import type { PlanRecord } from '@/types/dto';

const t = getTranslator('id');

/** Form edit satu paket + simpan lewat server action (riwayat dicatat server). */
export function AdminPlanForm({ plan }: { plan: PlanRecord }) {
  const [price, setPrice] = useState(String(plan.price));
  const [priceBefore, setPriceBefore] = useState(plan.priceBefore ? String(plan.priceBefore) : '');
  const [guestLimit, setGuestLimit] = useState(
    plan.guestLimit === null ? '' : String(plan.guestLimit),
  );
  const [galleryLimit, setGalleryLimit] = useState(String(plan.galleryLimit));
  const [features, setFeatures] = useState<Record<string, boolean>>({ ...plan.features });
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const save = (): void => {
    setStatus(null);
    const priceValue = Number(price);
    startTransition(async () => {
      const result = await updatePlanAction({
        tier: plan.tier,
        price: Number.isInteger(priceValue) ? priceValue : undefined,
        priceBefore: priceBefore.trim() === '' ? null : Number(priceBefore),
        guestLimit: guestLimit.trim() === '' ? null : Number(guestLimit),
        galleryLimit: Number(galleryLimit),
        features,
      });
      setStatus({ kind: result.status === 'ok' ? 'ok' : 'error', message: result.message });
    });
  };

  const featureKeys = Object.keys(features).sort();

  return (
    <article
      data-testid={`plan-card-${plan.tier}`}
      className="rounded-card border border-black/5 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg capitalize">{plan.name}</h3>
          <p className="text-muted text-[0.68rem]">
            {formatRupiah(plan.price)} · {plan.isActive ? t('admin.plans.active') : 'nonaktif'}
          </p>
        </div>
        <span className="text-muted text-[0.6rem] font-semibold tracking-[0.12em] uppercase">
          {plan.tier}
        </span>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="text-[0.68rem] font-semibold">
          {t('admin.plans.price')}
          <input
            value={price}
            inputMode="numeric"
            onChange={(event) => setPrice(event.target.value)}
            data-testid={`plan-price-${plan.tier}`}
            className="mt-1 w-full rounded-xl border border-black/10 px-3 py-1.5 text-sm"
          />
        </label>
        <label className="text-[0.68rem] font-semibold">
          {t('admin.plans.priceBefore')}
          <input
            value={priceBefore}
            inputMode="numeric"
            placeholder="—"
            onChange={(event) => setPriceBefore(event.target.value)}
            data-testid={`plan-price-before-${plan.tier}`}
            className="mt-1 w-full rounded-xl border border-black/10 px-3 py-1.5 text-sm"
          />
        </label>
        <label className="text-[0.68rem] font-semibold">
          {t('admin.plans.guestLimit')}
          <input
            value={guestLimit}
            inputMode="numeric"
            placeholder={t('admin.plans.unlimited')}
            onChange={(event) => setGuestLimit(event.target.value)}
            data-testid={`plan-guest-limit-${plan.tier}`}
            className="mt-1 w-full rounded-xl border border-black/10 px-3 py-1.5 text-sm"
          />
        </label>
        <label className="text-[0.68rem] font-semibold">
          {t('admin.plans.galleryLimit')}
          <input
            value={galleryLimit}
            inputMode="numeric"
            onChange={(event) => setGalleryLimit(event.target.value)}
            data-testid={`plan-gallery-limit-${plan.tier}`}
            className="mt-1 w-full rounded-xl border border-black/10 px-3 py-1.5 text-sm"
          />
        </label>
      </div>

      <fieldset className="mt-3">
        <legend className="text-[0.68rem] font-semibold">Fitur</legend>
        <div className="mt-1 grid grid-cols-2 gap-1 text-[0.68rem]">
          {featureKeys.map((key) => (
            <label key={key} className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={features[key] === true}
                onChange={(event) =>
                  setFeatures((current) => ({ ...current, [key]: event.target.checked }))
                }
                data-testid={`plan-feature-${plan.tier}-${key}`}
              />
              {key}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={save}
          disabled={pending}
          data-testid={`plan-save-${plan.tier}`}
          className="rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
        >
          {pending ? 'Menyimpan…' : t('admin.plans.save')}
        </button>
        {status ? (
          <p
            role="status"
            data-testid={`plan-status-${plan.tier}`}
            className={status.kind === 'ok' ? 'text-xs text-emerald-600' : 'text-xs text-red-600'}
          >
            {status.message}
          </p>
        ) : null}
      </div>
    </article>
  );
}
