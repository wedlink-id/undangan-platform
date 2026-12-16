'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getTranslator } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const t = getTranslator('id');

const NAV = [
  { href: '/admin', labelKey: 'admin.nav.summary' },
  { href: '/admin/tema', labelKey: 'admin.nav.themes' },
  { href: '/admin/paket', labelKey: 'admin.nav.plans' },
  { href: '/admin/pesanan', labelKey: 'admin.nav.orders' },
  { href: '/admin/pengguna', labelKey: 'admin.nav.users' },
  { href: '/admin/kata-terlarang', labelKey: 'admin.nav.words' },
  { href: '/admin/ulasan', labelKey: 'admin.nav.reviews' },
  { href: '/admin/program-vendor', labelKey: 'admin.nav.vendorProgram' },
  { href: '/admin/log', labelKey: 'admin.nav.logs' },
] as const;

/** Navigasi panel admin (hanya untuk super_admin — penjagaan ada di layout). */
export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label={t('admin.title')} data-testid="admin-nav" className="flex flex-wrap gap-1.5">
      {NAV.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            data-testid={`admin-nav-${item.href.split('/').filter(Boolean).slice(-1)[0] ?? 'ringkasan'}`}
            className={cn(
              'inline-flex min-h-11 items-center rounded-full px-3 text-xs font-medium',
              active ? 'bg-[#e11d48] text-white' : 'text-ink/70 bg-white hover:bg-black/[0.04]',
            )}
          >
            {t(item.labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}
