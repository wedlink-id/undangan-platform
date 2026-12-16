'use client';

import { useMemo, useState } from 'react';
import { formatRupiah } from '@/lib/marketing/plan-matrix';
import { vendorProfit } from '@/lib/vendor/profit';
import { FALLBACK_LEVELS, type LevelConfig, type RewardConfig } from '@/lib/vendor/config';
import type { PlanRecord } from '@/types/dto';

/**
 * Kalkulator keuntungan vendor (docs/17 §4). Semua angka dihitung dari
 * konfigurasi: harga paket (tabel `plans`), diskon level, biaya admin
 * pembayaran, dan poin reward — bukan angka tertulis di teks.
 */
export function ProfitCalculator({
  plans,
  adminFee,
  levels = FALLBACK_LEVELS,
  tiers,
}: {
  plans: PlanRecord[];
  adminFee: number;
  /** Konfigurasi level dari database (diubah super admin). */
  levels?: LevelConfig[];
  tiers?: RewardConfig[];
}) {
  const [tier, setTier] = useState(plans[1]?.tier ?? plans[0]?.tier ?? 'premium');
  const plan = plans.find((item) => item.tier === tier) ?? plans[0];
  const [sellPrice, setSellPrice] = useState(plan ? Math.round(plan.price * 1.5) : 150000);
  const [clients, setClients] = useState(10);
  const [paymentMode, setPaymentMode] = useState<'online' | 'manual'>('manual');

  const result = useMemo(
    () =>
      vendorProfit({
        planPrice: plan?.price ?? 0,
        sellPrice,
        clientsPerMonth: clients,
        adminFee,
        paymentMode,
        levels,
        tiers,
      }),
    [plan?.price, sellPrice, clients, adminFee, paymentMode, levels, tiers],
  );

  const levelNow = levels[0] ?? { label: 'Bronze', discountPct: 0 };

  return (
    <div className="grid gap-3 lg:grid-cols-[0.95fr_1.05fr]" data-testid="profit-calculator">
      <form
        className="space-y-3 rounded-[22px] border border-black/5 bg-white p-4"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="space-y-1">
          <label htmlFor="vendor-plan" className="text-xs font-semibold">
            Paket yang dijual
          </label>
          <select
            id="vendor-plan"
            data-testid="calc-plan"
            value={tier}
            onChange={(event) => setTier(event.target.value as PlanRecord['tier'])}
            className="min-h-11 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
          >
            {plans.map((item) => (
              <option key={item.id} value={item.tier}>
                {item.name} — modal {formatRupiah(item.price)}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="vendor-sell" className="text-xs font-semibold">
            Harga jual ke klien (Rp)
          </label>
          <input
            id="vendor-sell"
            data-testid="calc-sell"
            type="number"
            min={0}
            step={5000}
            value={sellPrice}
            onChange={(event) => setSellPrice(Number(event.target.value) || 0)}
            className="min-h-11 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="vendor-clients" className="text-xs font-semibold">
            Klien per bulan: <span className="font-display">{clients}</span>
          </label>
          <input
            id="vendor-clients"
            data-testid="calc-clients"
            type="range"
            min={1}
            max={50}
            value={clients}
            onChange={(event) => setClients(Number(event.target.value))}
            className="h-11 w-full accent-[#e11d48]"
          />
        </div>

        <fieldset className="space-y-1">
          <legend className="text-xs font-semibold">Metode pembayaran klien</legend>
          <div className="flex gap-1.5">
            {(
              [
                { id: 'manual', label: 'Transfer manual' },
                { id: 'online', label: `Online (+${formatRupiah(adminFee)})` },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={paymentMode === option.id}
                data-testid={`calc-mode-${option.id}`}
                onClick={() => setPaymentMode(option.id)}
                className={
                  paymentMode === option.id
                    ? 'inline-flex min-h-11 items-center rounded-full bg-black px-3 text-[0.7rem] font-semibold text-white'
                    : 'inline-flex min-h-11 items-center rounded-full border border-black/10 px-3 text-[0.7rem] font-medium'
                }
              >
                {option.label}
              </button>
            ))}
          </div>
        </fieldset>

        <p className="text-muted text-[0.65rem] leading-relaxed">
          Level awal {levelNow.label} (diskon {levelNow.discountPct}%). Diskon naik otomatis saat
          undangan aktif bertambah.
        </p>
      </form>

      <div className="space-y-2">
        <div className="rounded-[22px] border border-black/5 bg-white p-4">
          <dl className="grid grid-cols-2 gap-2 text-[0.72rem]">
            <div>
              <dt className="text-muted">Modal per undangan</dt>
              <dd className="font-display text-lg" data-testid="calc-modal">
                {formatRupiah(result.modalPerInvitation)}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Untung per undangan</dt>
              <dd className="font-display text-lg" data-testid="calc-profit">
                {formatRupiah(result.profitPerInvitation)}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Bulan pertama</dt>
              <dd className="font-display text-lg" data-testid="calc-month1">
                {formatRupiah(result.month1)}
              </dd>
            </div>
            <div>
              <dt className="text-muted">12 bulan</dt>
              <dd className="font-display text-lg" data-testid="calc-year1">
                {formatRupiah(result.year1)}
              </dd>
            </div>
          </dl>
          <p className="text-muted mt-2 text-[0.65rem]">
            Margin {result.marginPct}% · poin reward tahun pertama ±
            {result.pointsYear1.toLocaleString('id-ID')} poin
          </p>
        </div>

        <details className="rounded-[22px] border border-black/5 bg-white p-4">
          <summary className="cursor-pointer text-xs font-semibold">
            Rincian 12 bulan (level naik otomatis)
          </summary>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[20rem] text-[0.68rem]">
              <thead>
                <tr className="text-muted text-left">
                  <th className="py-1 pr-2 font-medium">Bulan</th>
                  <th className="py-1 pr-2 font-medium">Level</th>
                  <th className="py-1 pr-2 text-right font-medium">Klien</th>
                  <th className="py-1 pr-2 text-right font-medium">Modal</th>
                  <th className="py-1 text-right font-medium">Untung</th>
                </tr>
              </thead>
              <tbody>
                {result.months.map((month) => (
                  <tr key={month.month} className="border-t border-black/[0.04]">
                    <td className="py-1 pr-2">{month.month}</td>
                    <td className="py-1 pr-2">{month.level.label}</td>
                    <td className="py-1 pr-2 text-right">{month.clients}</td>
                    <td className="py-1 pr-2 text-right">
                      {formatRupiah(month.modalPerInvitation)}
                    </td>
                    <td className="py-1 text-right">{formatRupiah(month.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </div>
  );
}
