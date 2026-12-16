'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { applyThemeAction } from '@/features/invitations/dashboard-actions';
import { planLabel, themeAllowedForPlan } from '@/lib/plans/gating';
import { cn } from '@/lib/utils';
import type { PlanTier, ThemeRecord } from '@/types/dto';

const CATEGORIES = [
  'semua',
  'adat',
  'islami',
  'floral',
  'minimalis',
  'luxury',
  'vintage',
  'modern',
];
const TIERS: Array<'semua' | PlanTier> = ['semua', 'basic', 'premium', 'eksklusif', 'luxury'];

export interface ThemeGridProps {
  invitationId: string;
  plan: PlanTier;
  currentThemeSlug: string;
  themes: ThemeRecord[];
}

/**
 * Katalog tema + filter (kategori/paket/warna) + Terapkan dengan konfirmasi.
 * Ganti tema hanya mengganti `theme_slug`; konten tidak pernah disentuh.
 */
export function ThemeGrid({ invitationId, plan, currentThemeSlug, themes }: ThemeGridProps) {
  const router = useRouter();
  const [category, setCategory] = useState('semua');
  const [tier, setTier] = useState<(typeof TIERS)[number]>('semua');
  const [colorTerm, setColorTerm] = useState('');
  const [confirming, setConfirming] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const filtered = themes.filter((theme) => {
    if (category !== 'semua' && !theme.category.includes(category)) return false;
    if (tier !== 'semua' && theme.tier !== tier) return false;
    if (
      colorTerm &&
      !theme.palette.some((color) => color.toLowerCase().includes(colorTerm.toLowerCase()))
    )
      return false;
    return true;
  });

  const apply = (themeSlug: string): void => {
    startTransition(async () => {
      const result = await applyThemeAction({ invitationId, themeSlug });
      setConfirming(null);
      if (result.status === 'saved') {
        setNotice('Tema diterapkan. Konten undangan tidak berubah.');
        router.refresh();
        return;
      }
      setNotice(result.message);
    });
  };

  return (
    <div className="space-y-3" data-testid="theme-grid">
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Filter kategori"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="rounded-xl border border-black/10 bg-white px-2 py-1.5 text-xs"
        >
          {CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item === 'semua' ? 'Semua kategori' : item}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter paket"
          value={tier}
          onChange={(event) => setTier(event.target.value as (typeof TIERS)[number])}
          className="rounded-xl border border-black/10 bg-white px-2 py-1.5 text-xs"
        >
          {TIERS.map((item) => (
            <option key={item} value={item}>
              {item === 'semua' ? 'Semua paket' : planLabel(item)}
            </option>
          ))}
        </select>

        <input
          aria-label="Filter warna"
          value={colorTerm}
          onChange={(event) => setColorTerm(event.target.value)}
          placeholder="#e11d48"
          className="w-28 rounded-xl border border-black/10 bg-white px-2 py-1.5 text-xs"
        />
      </div>

      {notice ? (
        <p
          role="status"
          data-testid="theme-notice"
          className="rounded-xl bg-black/[0.04] px-3 py-2 text-xs"
        >
          {notice}
        </p>
      ) : null}

      <ul className="grid gap-3 sm:grid-cols-2">
        {filtered.map((theme) => {
          const allowed = themeAllowedForPlan(theme.tier, plan);
          const isCurrent = theme.slug === currentThemeSlug;
          return (
            <li key={theme.slug} className="rounded-2xl border border-black/5 bg-white/70 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{theme.name}</p>
                  <p className="text-muted text-[0.7rem] capitalize">
                    {theme.category.join(' · ')} · {planLabel(theme.tier)}
                  </p>
                </div>
                {isCurrent ? (
                  <span className="bg-primary/10 rounded-full px-2 py-0.5 text-[0.6rem] font-semibold text-[#be123c]">
                    Dipakai
                  </span>
                ) : null}
              </div>

              <p className="text-muted mt-1 line-clamp-2 text-[0.7rem]">{theme.description}</p>

              <div className="mt-2 flex gap-1">
                {theme.palette.slice(0, 5).map((color) => (
                  <span
                    key={color}
                    aria-hidden="true"
                    className="h-4 w-4 rounded-full border border-black/10"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>

              <div className="mt-3">
                {confirming === theme.slug ? (
                  <div className="space-y-1">
                    <p className="text-[0.7rem]">
                      Ganti ke <strong>{theme.name}</strong>? Konten tetap utuh.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => apply(theme.slug)}
                        disabled={pending}
                        data-testid={`confirm-theme-${theme.slug}`}
                        className="rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                      >
                        {pending ? 'Menerapkan…' : 'Ya, terapkan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirming(null)}
                        className="rounded-xl px-2 py-1.5 text-xs"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirming(theme.slug)}
                    disabled={!allowed || isCurrent}
                    data-testid={`apply-theme-${theme.slug}`}
                    className={cn(
                      'rounded-xl border px-3 py-1.5 text-xs font-semibold',
                      allowed
                        ? 'border-black/10 bg-white'
                        : 'text-muted cursor-not-allowed border-black/5 bg-black/[0.03]',
                    )}
                  >
                    {isCurrent
                      ? 'Sedang dipakai'
                      : allowed
                        ? 'Terapkan'
                        : `🔒 Paket ${planLabel(theme.tier)}`}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {filtered.length === 0 ? (
        <p className="text-muted text-xs">Tidak ada tema yang cocok dengan filter.</p>
      ) : null}
    </div>
  );
}
