import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { requireRole } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';

export const metadata: Metadata = { title: 'Area vendor', robots: { index: false, follow: false } };

const NAV = [
  { href: '/mitra', label: 'Ringkasan' },
  { href: '/mitra/harga', label: 'Harga jual' },
  { href: '/mitra/profil', label: 'Profil usaha' },
] as const;

/**
 * Area vendor (docs/17). Peran di database adalah `reseller`; seluruh akses
 * diperiksa di server dan RLS membatasi data ke vendor pemiliknya.
 */
export default async function VendorLayout({ children }: { children: ReactNode }) {
  const session = await requireRole(['reseller', 'super_admin']);
  const vendor = await (
    await getUserRepositories()
  ).vendors.getOwn({ id: session.id, role: session.role });
  if (session.role === 'reseller' && !vendor) redirect('/mitra/daftar');

  return (
    <div className="min-h-dvh bg-[#f6f1f3]">
      <header className="border-b border-black/5 bg-white/80 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-muted text-[0.6rem] tracking-[0.2em] uppercase">Area vendor</p>
            <p className="font-display truncate text-lg leading-tight">
              {vendor?.businessName ?? session.fullName}
            </p>
            {vendor ? (
              <p className="text-muted text-[0.65rem]">
                /{vendor.slug} · level {vendor.level}
              </p>
            ) : null}
          </div>
          <nav
            aria-label="Navigasi vendor"
            className="flex flex-wrap gap-1.5"
            data-testid="vendor-nav"
          >
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-ink/70 inline-flex min-h-11 items-center rounded-full bg-white px-3 text-[0.7rem] font-medium ring-1 ring-black/5"
                data-testid={`vendor-nav-${item.href.split('/').filter(Boolean).slice(-1)[0] ?? 'ringkasan'}`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/configuration"
              className="text-muted inline-flex min-h-11 items-center px-2 text-[0.7rem] font-medium underline underline-offset-4"
            >
              Dasbor
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6">{children}</main>
    </div>
  );
}
