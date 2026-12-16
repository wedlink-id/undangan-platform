'use client';

import { getTranslator } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useCompare } from '@/components/catalog/useCompare';

const t = getTranslator('id');

/**
 * Tombol "Bandingkan" pada kartu katalog & halaman detail (Fase 26B, docs/22 §2).
 * Batas 3 dijaga di helper murni; tombol hanya mencerminkan state bersama.
 *
 * `compact` dipakai di kartu sempit (carousel HP): ikon saja dengan label
 * aksesibel, supaya tidak mendorong tombol lain keluar layar.
 */
export function CompareToggle({ slug, compact = false }: { slug: string; compact?: boolean }) {
  const compare = useCompare();
  const selected = compare.has(slug);
  const label = selected ? t('catalog.compareSelected') : t('catalog.compareToggle');

  if (compact) {
    return (
      <button
        type="button"
        data-testid={`compare-${slug}`}
        aria-pressed={selected}
        aria-label={label}
        title={label}
        onClick={() => compare.toggle(slug)}
        className={cn(
          'flex size-11 items-center justify-center rounded-full bg-white/90 shadow-sm transition-colors focus-visible:ring-2 focus-visible:ring-[#e11d48] focus-visible:ring-offset-1 focus-visible:outline-none',
          selected ? 'text-white' : 'text-black/45 hover:text-black',
        )}
        style={selected ? { backgroundColor: '#1a1a1a' } : undefined}
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden="true">
          <rect
            x="3.5"
            y="4"
            width="7"
            height="16"
            rx="1.6"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <rect
            x="13.5"
            y="4"
            width="7"
            height="16"
            rx="1.6"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          {selected ? (
            <path d="m6 12 1.8 1.8L9.5 10" stroke="currentColor" strokeWidth="1.6" />
          ) : null}
        </svg>
      </button>
    );
  }

  return (
    <button
      type="button"
      data-testid={`compare-${slug}`}
      aria-pressed={selected}
      aria-label={label}
      onClick={() => compare.toggle(slug)}
      className={cn(
        'inline-flex min-h-11 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors',
        selected
          ? 'border-black bg-black text-white'
          : 'border-black/10 bg-white text-black/60 hover:border-black/30',
      )}
    >
      <span aria-hidden="true">{selected ? '✓' : '+'}</span>
      {label}
    </button>
  );
}
