'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import type { SectionKey } from '@/types/section-data';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';

const ITEMS: Array<{
  key: SectionKey;
  id: string;
  labelKey: 'home' | 'couple' | 'events' | 'gallery' | 'wishes' | 'gift';
  icon: string;
}> = [
  { key: 'cover', id: 'invitation-main', labelKey: 'home', icon: '⌂' },
  { key: 'couple', id: 'couple', labelKey: 'couple', icon: '♡' },
  { key: 'events', id: 'events', labelKey: 'events', icon: '❖' },
  { key: 'gallery', id: 'gallery', labelKey: 'gallery', icon: '▣' },
  { key: 'wishes', id: 'wishes', labelKey: 'wishes', icon: '✎' },
  { key: 'gift', id: 'gift', labelKey: 'gift', icon: '✦' },
];

export interface BottomNavProps {
  /** Section yang benar-benar dirender (dari section_order + visible). */
  available: ReadonlyArray<SectionKey>;
}

/**
 * Navigasi bawah (docs/05 "Elemen global"). Tema dapat mematikan lewat
 * `manifest.showBottomNav = false`. Hanya menampilkan section yang ada.
 */
export function BottomNav({ available }: BottomNavProps) {
  const { t } = useLanguage();
  const [active, setActive] = useState<string>('invitation-main');
  const set = new Set(available);

  // "Awal" selalu ada (kembali ke atas); item lain mengikuti section yang dirender.
  const items = ITEMS.filter((item) => item.key === 'cover' || set.has(item.key));
  const itemIds = items.map((item) => item.id).join(',');

  useEffect(() => {
    if (items.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setActive(visible.target.id);
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: [0.1, 0.5, 0.9] },
    );

    for (const item of items) {
      const element = document.getElementById(item.id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- itemIds meringkas daftar section
  }, [itemIds]);

  if (items.length === 0) return null;

  const goTo = (id: string) => {
    const element = document.getElementById(id);
    if (!element) return;
    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <nav
      aria-label={t('nav.menu')}
      data-testid="bottom-nav"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 mx-auto flex w-full max-w-[480px] items-stretch justify-around border-t border-current/10 bg-[color-mix(in_oklab,var(--c-surface)_92%,transparent)] backdrop-blur-md"
    >
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => goTo(item.id)}
          aria-current={active === item.id ? 'true' : undefined}
          aria-label={t(`nav.${item.labelKey}`)}
          className={cn(
            'flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[0.55rem] font-medium tracking-wide',
            active === item.id ? 'text-[var(--c-primary)]' : 'opacity-60',
          )}
        >
          <span aria-hidden="true" className="text-base leading-none">
            {item.icon}
          </span>
          {t(`nav.${item.labelKey}`)}
        </button>
      ))}
    </nav>
  );
}
