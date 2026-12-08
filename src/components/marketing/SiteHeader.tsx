'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { BRAND_NAME, BRAND_WORDS } from '@/lib/brand';
import { getTranslator } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const t = getTranslator('id');

/** Menu tambahan di bawah "Produk lain" (docs/14 §1). */
const MORE_MENU = [
  { href: '/pricelist#tambahan', label: 'Reveal Date', soon: true },
  { href: '/vendor', label: t('site.nav.vendor'), soon: true },
  { href: '/design?tab=acara-lain', label: 'Acara lain', soon: true },
  { href: '/pricelist#buku-tamu', label: t('site.nav.guestbook'), soon: true },
] as const;

const MAIN_LINKS = [
  { href: '/', label: t('site.nav.home'), match: (path: string) => path === '/' },
  {
    href: '/design',
    label: t('site.nav.design'),
    match: (path: string) => path.startsWith('/design'),
  },
  { href: '/pricelist#buku-tamu', label: t('site.nav.guestbook'), match: () => false },
  {
    href: '/pricelist',
    label: t('site.nav.pricing'),
    match: (path: string) => path.startsWith('/pricelist'),
  },
  {
    href: '/vendor',
    label: t('site.nav.vendor'),
    match: (path: string) => path.startsWith('/vendor'),
  },
] as const;

/** Logo teks: kata pertama gelap, sisanya aksen script (docs/14 §6). */
export function BrandLogo({ className }: { className?: string }) {
  const [first, ...rest] = BRAND_WORDS;
  return (
    <span className={cn('inline-flex items-baseline gap-1 leading-none', className)}>
      <span className="font-display text-[1.05rem] font-semibold tracking-tight">{first}</span>
      {rest.length > 0 ? (
        <span className="font-script text-primary text-[1.35rem]">{rest.join(' ')}</span>
      ) : null}
    </span>
  );
}

/**
 * Navbar mengambang (kartu putih membulat). Di layar kecil menu menjadi
 * hamburger, CTA "Buat undangan" tetap terlihat. Dropdown "Produk lain" bisa
 * dioperasikan keyboard (Enter/Esc/panah) dan menutup saat klik di luar.
 */
export function SiteHeader() {
  const pathname = usePathname() ?? '/';
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreWrap = useRef<HTMLLIElement>(null);

  // Tutup semua panel saat pindah halaman.
  useEffect(() => {
    setMenuOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    const onPointer = (event: MouseEvent) => {
      if (!moreWrap.current?.contains(event.target as Node)) setMoreOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [moreOpen]);

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-4">
      <a
        href="#konten"
        className="sr-only rounded-lg bg-black px-3 py-2 text-xs text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-3 focus:z-50"
      >
        {t('site.nav.skipToContent')}
      </a>

      <nav
        aria-label="Navigasi utama"
        data-testid="site-header"
        className="mx-auto flex w-full max-w-6xl items-center gap-2 rounded-full border border-black/5 bg-white/95 px-3 py-2 shadow-[0_14px_34px_-26px_rgba(0,0,0,0.5)] backdrop-blur sm:gap-4 sm:px-5"
      >
        <Link href="/" aria-label={BRAND_NAME} className="shrink-0" data-testid="site-logo">
          <BrandLogo />
        </Link>

        <ul className="ml-auto hidden items-center gap-1 text-[0.8rem] lg:flex">
          {MAIN_LINKS.map((link) => {
            const active = link.match(pathname);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'rounded-full px-3 py-1.5 transition-colors',
                    active ? 'bg-black/[0.06] font-semibold' : 'text-muted hover:text-ink',
                  )}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}

          <li className="relative" ref={moreWrap}>
            <button
              type="button"
              aria-expanded={moreOpen}
              aria-controls="menu-produk-lain"
              data-testid="nav-more"
              onClick={() => setMoreOpen((open) => !open)}
              className="text-muted hover:text-ink flex items-center gap-1 rounded-full px-3 py-1.5"
            >
              {t('site.nav.more')}
              <span
                aria-hidden="true"
                className={cn('text-[0.6rem] transition-transform', moreOpen && 'rotate-180')}
              >
                ▾
              </span>
            </button>
            <ul
              id="menu-produk-lain"
              hidden={!moreOpen}
              className="absolute right-0 mt-2 w-56 rounded-2xl border border-black/5 bg-white p-1.5 shadow-xl"
            >
              {MORE_MENU.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[0.8rem] hover:bg-black/[0.04]"
                  >
                    {item.label}
                    {item.soon ? (
                      <span className="text-muted rounded-full bg-black/[0.06] px-1.5 py-0.5 text-[0.55rem] tracking-wide uppercase">
                        {t('site.nav.soon')}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        </ul>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <Link
            href="/login"
            data-testid="nav-login"
            className="hidden rounded-full border border-black/10 px-3 py-1.5 text-[0.8rem] font-medium sm:inline-flex"
          >
            {t('site.nav.login')}
          </Link>
          <Link
            href="/configuration/new"
            data-testid="nav-create"
            className="rounded-full bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3.5 py-2 text-[0.78rem] font-semibold text-white sm:px-4"
          >
            {t('site.nav.create')}
          </Link>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="menu-mobile"
            aria-label={menuOpen ? t('site.nav.menuClose') : t('site.nav.menuOpen')}
            data-testid="nav-hamburger"
            onClick={() => setMenuOpen((open) => !open)}
            className="ml-0.5 flex size-9 flex-col items-center justify-center gap-1 rounded-full border border-black/10 lg:hidden"
          >
            <span
              aria-hidden="true"
              className={cn(
                'h-[1.5px] w-4 bg-black transition-transform',
                menuOpen && 'translate-y-[5px] rotate-45',
              )}
            />
            <span
              aria-hidden="true"
              className={cn('h-[1.5px] w-4 bg-black', menuOpen && 'opacity-0')}
            />
            <span
              aria-hidden="true"
              className={cn(
                'h-[1.5px] w-4 bg-black transition-transform',
                menuOpen && '-translate-y-[5px] -rotate-45',
              )}
            />
          </button>
        </div>
      </nav>

      {menuOpen ? (
        <div
          id="menu-mobile"
          data-testid="nav-mobile-panel"
          className="mx-auto mt-2 w-full max-w-6xl rounded-[24px] border border-black/5 bg-white p-3 shadow-xl lg:hidden"
        >
          <ul className="grid gap-0.5">
            {MAIN_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="block rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-black/[0.04]"
                  aria-current={link.match(pathname) ? 'page' : undefined}
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li className="border-t border-black/5 pt-1">
              <p className="text-muted px-3 pt-2 pb-1 text-[0.6rem] font-semibold tracking-[0.18em] uppercase">
                {t('site.nav.more')}
              </p>
              <ul>
                {MORE_MENU.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-black/[0.04]"
                    >
                      {item.label}
                      {item.soon ? (
                        <span className="text-muted text-[0.55rem] tracking-wide uppercase">
                          {t('site.nav.soon')}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
            <li className="border-t border-black/5 pt-2">
              <Link
                href="/login"
                className="block rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-black/[0.04]"
              >
                {t('site.nav.login')}
              </Link>
            </li>
          </ul>
        </div>
      ) : null}
    </header>
  );
}
