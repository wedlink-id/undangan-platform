'use client';

// Mockup tema sudah berupa WebP berukuran pas: lewati optimizer Next agar
// tidak ada permintaan gambar yang menggantung (lihat next.config.ts).
import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { FEATURED } from '@/lib/marketing/copy';
import { cn } from '@/lib/utils';

export interface FeaturedTheme {
  slug: string;
  name: string;
  description: string;
  tier: string;
  image: string;
  womanName: string;
  manName: string;
  tags: string[];
  category: string[];
  badges: string[];
}

/**
 * Katalog unggulan (docs/14 §2.5): empat tema besar, tab filter, tombol coba
 * langsung, dan strip nama tema bergulir. Semua gambar adalah mockup asli.
 */
export function FeaturedSection({ themes }: { themes: FeaturedTheme[] }) {
  const [tab, setTab] = useState<string>('semua');

  const filtered = useMemo(() => {
    if (tab === 'semua') return themes;
    return themes.filter(
      (theme) =>
        theme.category.includes(tab) ||
        theme.tags.includes(tab) ||
        theme.badges.includes('3d') ||
        (tab === 'animasi-3d' && theme.badges.includes('animasi')),
    );
  }, [tab, themes]);

  const visible = filtered.length > 0 ? filtered : themes;

  return (
    <section aria-labelledby="featured-title" className="px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="featured-title"
              className="font-display text-2xl leading-tight text-balance sm:text-3xl"
            >
              {FEATURED.title}
            </h2>
            <p className="text-muted mt-1.5 max-w-lg text-sm">{FEATURED.lead}</p>
          </div>
          <Link
            href="/design"
            className="text-primary text-xs font-semibold underline underline-offset-4"
          >
            {FEATURED.seeAll} →
          </Link>
        </div>

        <div
          role="tablist"
          aria-label={FEATURED.title}
          className="mt-4 flex [scrollbar-width:none] gap-1 overflow-x-auto rounded-full bg-black/[0.04] p-1"
        >
          {FEATURED.tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              data-testid={`featured-tab-${item.id}`}
              onClick={() => setTab(item.id)}
              className={cn(
                'inline-flex min-h-11 shrink-0 items-center rounded-full px-3.5 text-xs font-semibold transition-colors',
                tab === item.id ? 'bg-white shadow-sm' : 'text-black/55',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" data-testid="featured-grid">
          {visible.slice(0, 4).map((theme) => (
            <li key={theme.slug}>
              <article className="flex h-full flex-col overflow-hidden rounded-[22px] border border-black/5 bg-white shadow-[0_20px_44px_-36px_rgba(0,0,0,0.6)]">
                <div className="relative aspect-[5/4] bg-[#f5f2f1]">
                  <Image
                    src={theme.image}
                    alt={`Mockup tema ${theme.name}`}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 300px"
                    loading="lazy"
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col gap-1 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base leading-tight">{theme.name}</h3>
                    <span className="text-muted shrink-0 text-[0.55rem] font-semibold tracking-[0.12em] uppercase">
                      {theme.tier}
                    </span>
                  </div>
                  <p className="text-muted text-[0.66rem]">
                    {theme.womanName} &amp; {theme.manName}
                  </p>
                  <Link
                    href={`/design/coba/${theme.slug}`}
                    data-testid={`featured-try-${theme.slug}`}
                    className="mt-auto inline-flex min-h-11 items-center justify-center rounded-xl border border-black/10 px-2.5 text-center text-[0.68rem] font-semibold"
                  >
                    {FEATURED.tryNow}
                  </Link>
                </div>
              </article>
            </li>
          ))}
        </ul>

        <div className="mt-4 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <ul className="flex w-max gap-2 text-[0.7rem] motion-safe:animate-[marquee-scroll_38s_linear_infinite]">
            {[0, 1].map((pass) => (
              <li key={pass} className="flex gap-2" aria-hidden={pass === 1 ? true : undefined}>
                {themes.map((theme) => (
                  <span
                    key={`${pass}-${theme.slug}`}
                    className="text-muted rounded-full border border-black/10 bg-white/70 px-2.5 py-1 whitespace-nowrap"
                  >
                    {theme.name}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
