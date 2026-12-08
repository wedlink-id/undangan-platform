'use client';

import { useState, useTransition } from 'react';
import { updateThemeAction } from '@/features/admin/actions';
import { getTranslator } from '@/lib/i18n';
import type { ThemeRecord } from '@/types/dto';

const t = getTranslator('id');

const TIERS = ['basic', 'premium', 'eksklusif', 'luxury'] as const;

/**
 * Satu baris tema di panel admin: terbitkan, tier, badge Terlaris, urutan, dan
 * statistik pemakaian. Semua aksi dikirim ke server action yang memvalidasi
 * peran + input; baris ini hanya menampilkan hasilnya.
 */
export function AdminThemeRow({ theme }: { theme: ThemeRecord }) {
  const [isPublished, setIsPublished] = useState(theme.isPublished);
  const [tier, setTier] = useState(theme.tier);
  const [order, setOrder] = useState(String(theme.sortOrder));
  const [usage, setUsage] = useState(String(theme.usageCount30d ?? 0));
  const [bestseller, setBestseller] = useState(theme.badges.includes('populer'));
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const save = (patch: Record<string, unknown>): void => {
    setStatus(null);
    startTransition(async () => {
      const result = await updateThemeAction({ slug: theme.slug, ...patch });
      setStatus({ kind: result.status === 'ok' ? 'ok' : 'error', message: result.message });
    });
  };

  const saveBadges = (next: boolean): void => {
    const badges = next
      ? [...new Set([...theme.badges, 'populer'])]
      : theme.badges.filter((badge) => badge !== 'populer');
    save({ badges });
  };

  return (
    <tr data-testid={`theme-row-${theme.slug}`} className="border-t border-black/5 align-top">
      <td className="px-3 py-2">
        <p className="text-xs font-semibold">{theme.name}</p>
        <p className="text-muted text-[0.65rem]">
          {theme.family ?? '—'} · {theme.slug}
        </p>
        <p className="text-muted text-[0.6rem]">
          {t('admin.themes.variant')}: {theme.slug}
        </p>
      </td>
      <td className="px-3 py-2">
        <select
          aria-label={`Tier ${theme.name}`}
          value={tier}
          onChange={(event) => {
            const next = event.target.value as ThemeRecord['tier'];
            setTier(next);
            save({ tier: next });
          }}
          className="rounded-lg border border-black/10 px-2 py-1 text-xs"
          data-testid={`theme-tier-${theme.slug}`}
        >
          {TIERS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2">
        <label className="flex items-center gap-1 text-[0.68rem]">
          <input
            type="checkbox"
            checked={bestseller}
            onChange={(event) => {
              setBestseller(event.target.checked);
              saveBadges(event.target.checked);
            }}
            data-testid={`theme-bestseller-${theme.slug}`}
          />
          {t('admin.themes.bestseller')}
        </label>
      </td>
      <td className="px-3 py-2">
        <input
          aria-label={`Urutan ${theme.name}`}
          value={order}
          inputMode="numeric"
          onChange={(event) => setOrder(event.target.value)}
          onBlur={() => {
            const value = Number(order);
            if (Number.isInteger(value) && value >= 0) save({ sortOrder: value });
          }}
          className="w-16 rounded-lg border border-black/10 px-2 py-1 text-xs"
        />
      </td>
      <td className="px-3 py-2">
        <input
          aria-label={`Pemakaian ${theme.name}`}
          value={usage}
          inputMode="numeric"
          onChange={(event) => setUsage(event.target.value)}
          onBlur={() => {
            const value = Number(usage);
            if (Number.isInteger(value) && value >= 0) save({ usageCount30d: value });
          }}
          className="w-16 rounded-lg border border-black/10 px-2 py-1 text-xs"
          data-testid={`theme-usage-${theme.slug}`}
        />
      </td>
      <td className="px-3 py-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            const next = !isPublished;
            setIsPublished(next);
            save({ isPublished: next });
          }}
          data-testid={`theme-publish-${theme.slug}`}
          aria-pressed={isPublished}
          className={
            'rounded-full px-2.5 py-1 text-[0.62rem] font-semibold ' +
            (isPublished ? 'bg-emerald-100 text-emerald-800' : 'text-ink/60 bg-black/[0.06]')
          }
        >
          {isPublished ? t('admin.themes.publish') : t('admin.themes.hide')}
        </button>
        <a
          href={`/design/${theme.slug}`}
          target="_blank"
          rel="noreferrer"
          className="text-primary ml-2 text-[0.62rem] font-semibold underline underline-offset-4"
        >
          {t('admin.themes.preview')}
        </a>
        {status ? (
          <p
            role="status"
            data-testid={`theme-status-${theme.slug}`}
            className={
              'mt-1 text-[0.6rem] ' + (status.kind === 'ok' ? 'text-emerald-600' : 'text-red-600')
            }
          >
            {status.message}
          </p>
        ) : null}
      </td>
    </tr>
  );
}
