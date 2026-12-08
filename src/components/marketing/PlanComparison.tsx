import { Fragment } from 'react';
import type { PlanTier } from '@/types/dto';
import { MATRIX_GROUPS, PLAN_MATRIX, TIER_LABEL } from '@/lib/marketing/plan-matrix';

/**
 * Tabel perbandingan fitur (docs/14 §3) yang disusun dari matriks docs/13.
 * Dirender sebagai tabel HTML asli dengan kolom pertama lengket saat digeser
 * di HP, plus keterangan "geser" untuk pengguna layar kecil.
 */
export function PlanComparison({ tiers }: { tiers: PlanTier[] }) {
  const columns =
    tiers.length > 0 ? tiers : (['basic', 'premium', 'eksklusif', 'luxury'] as PlanTier[]);

  return (
    <div>
      <p className="text-muted mb-1.5 text-[0.62rem] sm:hidden">
        Geser tabel untuk melihat paket lain
      </p>
      <div className="overflow-x-auto rounded-[22px] border border-black/5 bg-white">
        <table className="w-full min-w-[34rem] border-collapse text-[0.72rem]">
          <caption className="sr-only">Perbandingan fitur paket undangan</caption>
          <thead>
            <tr className="bg-black/[0.03] text-left">
              <th scope="col" className="sticky left-0 z-10 bg-[#faf7f7] px-3 py-2 font-semibold">
                Fitur
              </th>
              {columns.map((tier) => (
                <th
                  key={tier}
                  scope="col"
                  className="px-2 py-2 text-center font-semibold whitespace-nowrap"
                >
                  {TIER_LABEL[tier]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MATRIX_GROUPS.map((group) => (
              <Fragment key={group}>
                <tr>
                  <th
                    scope="colgroup"
                    colSpan={columns.length + 1}
                    className="bg-white px-3 pt-3 pb-1 text-left text-[0.6rem] font-semibold tracking-[0.16em] uppercase"
                  >
                    {group}
                  </th>
                </tr>
                {PLAN_MATRIX.filter((row) => row.group === group).map((row) => (
                  <tr key={row.label} className="border-t border-black/[0.04]">
                    <th
                      scope="row"
                      className="sticky left-0 z-10 bg-white px-3 py-1.5 text-left font-normal"
                    >
                      {row.label}
                    </th>
                    {columns.map((tier) => (
                      <td
                        key={tier}
                        className={
                          row.values[tier] === '—'
                            ? 'text-muted/60 px-2 py-1.5 text-center'
                            : 'px-2 py-1.5 text-center'
                        }
                      >
                        {row.values[tier]}
                      </td>
                    ))}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
