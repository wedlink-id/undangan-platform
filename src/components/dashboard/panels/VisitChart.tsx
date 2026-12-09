'use client';

import { useState } from 'react';
import type { VisitStats } from '@/lib/invitations/visits';

/**
 * Grafik kunjungan (docs/15 §2) dari kunjungan asli. Bila belum ada kunjungan,
 * grafik menampilkan nol dan menjelaskan mengapa — bukan angka contoh.
 */
export function VisitChart({ stats7, stats30 }: { stats7: VisitStats; stats30: VisitStats }) {
  const [range, setRange] = useState<'7' | '30'>('7');
  const stats = range === '7' ? stats7 : stats30;
  const max = Math.max(1, stats.peak);

  return (
    <section
      data-testid="visit-chart"
      className="rounded-card border border-black/5 bg-white p-4 shadow-sm"
      aria-labelledby="visit-chart-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="visit-chart-title" className="text-sm font-semibold">
            Kunjungan undangan
          </h2>
          <p className="text-muted text-[0.66rem]">
            {stats.total} kunjungan · {stats.uniqueDays} hari aktif
          </p>
        </div>
        <div className="flex gap-1" role="group" aria-label="Rentang kunjungan">
          {(['7', '30'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setRange(option)}
              aria-pressed={range === option}
              data-testid={`visit-range-${option}`}
              className={
                'inline-flex min-h-11 items-center rounded-full px-2.5 text-[0.65rem] font-semibold ' +
                (range === option ? 'bg-[#e11d48] text-white' : 'text-ink/70 bg-black/[0.05]')
              }
            >
              {option} hari
            </button>
          ))}
        </div>
      </div>

      {stats.total === 0 ? (
        <p className="text-muted mt-3 rounded-xl bg-black/[0.03] px-3 py-3 text-[0.7rem] leading-relaxed">
          Belum ada kunjungan tercatat pada rentang ini. Grafik muncul otomatis setelah tamu membuka
          tautan undangan.
        </p>
      ) : (
        <div
          className="mt-3 flex h-24 items-end gap-[3px]"
          role="img"
          aria-label={`Kunjungan ${range} hari terakhir`}
        >
          {stats.days.map((day) => (
            <span
              key={day.date}
              title={`${day.date}: ${day.count}`}
              className="flex-1 rounded-t bg-gradient-to-t from-[#e11d48] to-[#fb7185]"
              style={{ height: `${Math.max(4, (day.count / max) * 100)}%` }}
            />
          ))}
        </div>
      )}

      <div className="text-muted mt-1 flex justify-between text-[0.55rem]">
        <span>{stats.days[0]?.date.slice(5)}</span>
        <span>{stats.days[stats.days.length - 1]?.date.slice(5)}</span>
      </div>
    </section>
  );
}
