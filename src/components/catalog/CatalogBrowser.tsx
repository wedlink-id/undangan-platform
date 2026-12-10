'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getTranslator } from '@/lib/i18n';
import { COLOR_CHIPS } from '@/lib/catalog/colors';
import {
  EMPTY_FILTERS,
  GAYA_CHIPS,
  PAKET_CHIPS,
  chipCounts,
  emptyStateSuggestions,
  filterThemes,
  isFilterActive,
  toCatalogSearch,
  type CatalogFilters,
} from '@/lib/catalog/query';
import type { CatalogRowConfig, CatalogTheme } from '@/lib/catalog/types';
import { cn } from '@/lib/utils';
import { CatalogCard } from '@/components/catalog/CatalogCard';
import { CatalogRow } from '@/components/catalog/CatalogRow';
import { LazyRow } from '@/components/catalog/LazyRow';
import { useFavorites } from '@/components/catalog/useFavorites';

const t = getTranslator('id');

export interface CatalogBrowserProps {
  themes: CatalogTheme[];
  rows: CatalogRowConfig[];
  initialFilters: CatalogFilters;
}

/**
 * Katalog publik interaktif (docs/12 §2): tab, pencarian, chip multi-pilih,
 * dan baris kurasi. State hidup di URL sehingga bisa dibagikan dan tombol
 * back browser bekerja.
 */
export function CatalogBrowser({ themes, rows, initialFilters }: CatalogBrowserProps) {
  const router = useRouter();
  const [filters, setFilters] = useState<CatalogFilters>(initialFilters);
  const [query, setQuery] = useState(initialFilters.q);
  const searchTimer = useRef<number | null>(null);

  // Sinkron saat pengguna menekan back/forward (URL berubah dari luar state).
  useEffect(() => {
    setFilters(initialFilters);
    setQuery(initialFilters.q);
  }, [initialFilters]);

  const navigate = useCallback(
    (next: CatalogFilters, mode: 'push' | 'replace' = 'push') => {
      setFilters(next);
      const href = `/design${toCatalogSearch(next)}`;
      if (mode === 'replace') router.replace(href, { scroll: false });
      else router.push(href, { scroll: false });
    },
    [router],
  );

  const toggle = (group: 'gaya' | 'warna' | 'paket', id: string) => {
    const current = filters[group];
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    navigate({ ...filters, [group]: next, q: query });
  };

  const onSearch = (value: string) => {
    setQuery(value);
    if (searchTimer.current) window.clearTimeout(searchTimer.current);
    const next = { ...filters, q: value };
    searchTimer.current = window.setTimeout(() => navigate(next, 'replace'), 250);
  };

  useEffect(
    () => () => {
      if (searchTimer.current) window.clearTimeout(searchTimer.current);
    },
    [],
  );

  const clearAll = () => navigate({ ...EMPTY_FILTERS, tab: filters.tab });

  const counts = chipCounts(themes);
  const active = isFilterActive(filters);
  const favorites = useFavorites();
  const favoriteSet = new Set(favorites.slugs);
  const baseResults = active ? filterThemes(themes, filters) : [];
  // Filter favorit diterapkan setelah filter katalog biasa: semantiknya tetap
  // AND (tema harus cocok filter DAN tersimpan di peramban ini).
  const results = filters.favorit
    ? baseResults.filter((theme) => favoriteSet.has(theme.slug))
    : baseResults;
  const suggestions = emptyStateSuggestions(filters, themes);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div
          role="tablist"
          aria-label={t('catalog.title')}
          className="flex gap-1 rounded-full bg-black/[0.04] p-1"
        >
          {(
            [
              { id: 'pernikahan', label: t('catalog.tabWedding') },
              { id: 'acara-lain', label: t('catalog.tabOther') },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filters.tab === tab.id}
              data-testid={`catalog-tab-${tab.id}`}
              onClick={() =>
                router.push(`/design${toCatalogSearch({ ...filters, tab: tab.id, q: query })}`, {
                  scroll: false,
                })
              }
              className={cn(
                'min-h-11 rounded-full px-3.5 text-xs font-semibold transition-colors',
                filters.tab === tab.id ? 'bg-white shadow-sm' : 'text-black/60',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <label htmlFor="catalog-search" className="sr-only">
            {t('catalog.searchLabel')}
          </label>
          <input
            id="catalog-search"
            type="search"
            data-testid="catalog-search"
            value={query}
            onChange={(event) => onSearch(event.target.value)}
            placeholder={t('catalog.searchPlaceholder')}
            className="min-h-11 w-full rounded-full border border-black/10 bg-white px-4 pr-9 text-sm"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-black/30"
          >
            ⌕
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="catalog-favorites-toggle"
          aria-pressed={Boolean(filters.favorit)}
          onClick={() => navigate({ ...filters, favorit: !filters.favorit, q: query })}
          className={cn(
            'inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors',
            filters.favorit
              ? 'border-[#e11d48] bg-[#e11d48] text-white'
              : 'border-black/10 bg-white text-black/70 hover:border-[#e11d48]',
          )}
        >
          <span aria-hidden="true">♥</span>
          {t('catalog.favoritesShow')}
          {favorites.ready && favorites.count > 0 ? (
            <span
              className={cn(
                'rounded-full px-1.5 text-[0.62rem] tabular-nums',
                filters.favorit ? 'bg-white/20' : 'bg-black/[0.06]',
              )}
            >
              {favorites.count}
            </span>
          ) : null}
        </button>
        <Link
          href="/design/kuis"
          data-testid="catalog-quiz-link"
          className="inline-flex min-h-10 items-center rounded-full border border-black/10 bg-white px-3.5 text-xs font-semibold text-black/70 hover:border-black/30"
        >
          {t('catalog.quizCta')}
        </Link>
      </div>

      {filters.tab === 'acara-lain' ? (
        <div
          data-testid="catalog-other-soon"
          className="rounded-[20px] border border-dashed border-black/15 bg-white/60 p-8 text-center"
        >
          <p className="font-display text-lg">{t('catalog.tabOther')}</p>
          <p className="text-muted mx-auto mt-1 max-w-md text-sm">{t('catalog.otherSoon')}</p>
        </div>
      ) : null}

      <div data-testid="catalog-chips" role="group" aria-label={t('catalog.filtersLabel')}>
        <p className="text-muted mb-1.5 text-[0.6rem] font-semibold tracking-[0.2em] uppercase">
          {t('catalog.gayaLabel')}
        </p>
        <ul className="flex [scrollbar-width:none] gap-1.5 overflow-x-auto pb-1">
          {GAYA_CHIPS.map((chip) => {
            const selected = chip.clear
              ? filters.gaya.length === 0
              : filters.gaya.includes(chip.id);
            return (
              <li key={chip.id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={selected}
                  data-testid={`chip-gaya-${chip.id}`}
                  onClick={() =>
                    chip.clear
                      ? navigate({ ...filters, gaya: [], q: query })
                      : toggle('gaya', chip.id)
                  }
                  className={cn(
                    'min-h-11 rounded-full border px-3 text-xs font-medium transition-colors',
                    selected
                      ? 'border-[#e11d48] bg-[#e11d48] text-white'
                      : 'border-black/10 bg-white hover:border-black/25',
                  )}
                >
                  {chip.label}
                  {!chip.clear && counts[chip.id] ? (
                    <span className="ml-1.5 text-[0.62rem] opacity-70">{counts[chip.id]}</span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>

        <p className="text-muted mt-3 mb-1.5 text-[0.6rem] font-semibold tracking-[0.2em] uppercase">
          {t('catalog.warnaLabel')}
        </p>
        <ul className="flex [scrollbar-width:none] gap-1.5 overflow-x-auto pb-1">
          {COLOR_CHIPS.map((chip) => {
            const selected = filters.warna.includes(chip.id);
            return (
              <li key={chip.id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={selected}
                  data-testid={`chip-warna-${chip.id}`}
                  onClick={() => toggle('warna', chip.id)}
                  className={cn(
                    'flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors',
                    selected
                      ? 'border-[#e11d48] bg-[#e11d48] text-white'
                      : 'border-black/10 bg-white hover:border-black/25',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-full ring-1 ring-black/10"
                    style={{ backgroundColor: chip.swatch }}
                  />
                  {chip.label}
                </button>
              </li>
            );
          })}
        </ul>

        <p className="text-muted mt-3 mb-1.5 text-[0.6rem] font-semibold tracking-[0.2em] uppercase">
          {t('catalog.paketLabel')}
        </p>
        <ul className="flex [scrollbar-width:none] gap-1.5 overflow-x-auto pb-1">
          {PAKET_CHIPS.map((chip) => {
            const selected = filters.paket.includes(chip.id);
            return (
              <li key={chip.id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={selected}
                  data-testid={`chip-paket-${chip.id}`}
                  onClick={() => toggle('paket', chip.id)}
                  className={cn(
                    'min-h-11 rounded-full border px-3 text-xs font-medium transition-colors',
                    selected
                      ? 'border-black bg-black text-white'
                      : 'border-black/10 bg-white hover:border-black/25',
                  )}
                >
                  {chip.label}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {active ? (
        <div id="semua-desain" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-muted text-xs" data-testid="catalog-result-count">
              {t('catalog.resultCount', { count: results.length })}
            </p>
            <button
              type="button"
              onClick={clearAll}
              data-testid="catalog-clear-all"
              className="text-xs font-semibold text-[#e11d48] underline underline-offset-4"
            >
              {t('catalog.clearAll')}
            </button>
          </div>

          {results.length > 0 ? (
            <ul
              data-testid="design-grid"
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
            >
              {results.map((theme, index) => (
                <li key={theme.slug}>
                  <CatalogCard theme={theme} priority={index < 4} />
                </li>
              ))}
            </ul>
          ) : filters.favorit ? (
            <div
              data-testid="catalog-favorites-empty"
              className="rounded-[20px] border border-dashed border-black/15 bg-white/70 p-8 text-center"
            >
              <p className="font-display text-lg">{t('catalog.favoritesTitle')}</p>
              <p className="text-muted mx-auto mt-1 max-w-sm text-sm">
                {t('catalog.favoritesEmpty')}
              </p>
              <p className="text-muted mt-2 text-[0.68rem]">{t('catalog.favoritesSavedLocally')}</p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-4 rounded-full bg-black px-4 py-1.5 text-xs font-semibold text-white"
              >
                {t('catalog.clearAll')}
              </button>
            </div>
          ) : (
            <div
              data-testid="catalog-empty"
              className="rounded-[20px] border border-dashed border-black/15 bg-white/70 p-8 text-center"
            >
              <p className="font-display text-lg">{t('catalog.emptyTitle')}</p>
              <p className="text-muted mx-auto mt-1 max-w-sm text-sm">{t('catalog.emptyBody')}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                {suggestions.chips.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    data-testid={`suggest-${chip.id}`}
                    onClick={() => toggle(chip.group, chip.id)}
                    className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium"
                  >
                    {t('catalog.emptySuggestion')}: {chip.label}
                  </button>
                ))}
                {suggestions.clearAll ? (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="rounded-full bg-black px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    {t('catalog.clearAll')}
                  </button>
                ) : null}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-8" data-testid="catalog-rows">
          {rows.map((row) => (
            <LazyRow key={row.id} id={row.id}>
              <CatalogRow row={row} />
            </LazyRow>
          ))}
        </div>
      )}
    </div>
  );
}
