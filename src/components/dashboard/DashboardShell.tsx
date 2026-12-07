'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { logoutAction } from '@/app/(auth)/actions';
import { NavIcon, type IconName } from '@/components/dashboard/icons';
import { cn } from '@/lib/utils';

interface NavItem {
  segment: string;
  label: string;
  icon: IconName;
}

const NAV: NavItem[] = [
  { segment: '', label: 'Dasbor', icon: 'home' },
  { segment: '/appearance', label: 'Tampilan', icon: 'palette' },
  { segment: '/guests', label: 'Tamu', icon: 'users' },
  { segment: '/settings', label: 'Pengaturan', icon: 'settings' },
  { segment: '/extras', label: 'Ekstra', icon: 'sparkles' },
  { segment: '/help', label: 'Bantuan', icon: 'help' },
];

export interface DashboardShellProps {
  invitationId: string;
  slug: string;
  coupleTitle: string;
  planLabel: string;
  userName: string;
  children: ReactNode;
}

/**
 * Kerangka dashboard (docs/03 §9): sidebar ikon di desktop, bottom tab bar di
 * HP. Panel konten putih lembut dengan aksen merah-pink.
 */
export function DashboardShell({
  invitationId,
  slug,
  coupleTitle,
  planLabel,
  userName,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const base = `/configuration/${invitationId}`;
  const isActive = (segment: string): boolean => {
    const href = `${base}${segment}`;
    if (segment === '') return pathname === base;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-dvh bg-[#f6f1f3]">
      <div className="mx-auto flex w-full max-w-[1500px]">
        <aside className="sticky top-0 hidden h-dvh w-[236px] shrink-0 flex-col border-r border-black/5 bg-white/70 px-3 py-5 backdrop-blur md:flex">
          <Link href="/configuration" className="px-2">
            <span className="font-script text-primary text-2xl leading-none">Undangan Digital</span>
          </Link>

          <div className="mt-5 rounded-2xl bg-gradient-to-br from-[#e11d48] to-[#fb7185] px-3 py-3 text-white">
            <p className="text-[0.6rem] tracking-[0.18em] uppercase opacity-80">Undangan</p>
            <p className="font-display truncate text-sm leading-tight">{coupleTitle}</p>
            <p className="mt-0.5 truncate text-[0.65rem] opacity-80">
              /{slug} · {planLabel}
            </p>
          </div>

          <nav aria-label="Navigasi undangan" className="mt-4 flex flex-1 flex-col gap-1">
            {NAV.map((item) => {
              const active = isActive(item.segment);
              return (
                <Link
                  key={item.label}
                  href={`${base}${item.segment}`}
                  aria-current={active ? 'page' : undefined}
                  data-testid={`nav-${item.label.toLowerCase()}`}
                  className={cn(
                    'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-gradient-to-r from-[#e11d48] to-[#fb7185] text-white shadow-sm'
                      : 'text-ink/75 hover:bg-black/[0.04]',
                  )}
                >
                  <NavIcon name={item.icon} className="h-4.5 w-4.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-3 border-t border-black/5 pt-3">
            <p className="text-muted truncate px-3 text-xs">{userName}</p>
            <form action={logoutAction} className="mt-1">
              <button
                type="submit"
                className="text-muted w-full rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-black/[0.04]"
              >
                Keluar
              </button>
            </form>
          </div>
        </aside>

        <div className="min-w-0 flex-1 pb-20 md:pb-0">
          <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-black/5 bg-white/80 px-4 py-3 backdrop-blur md:hidden">
            <Link href="/configuration" className="min-w-0">
              <p className="font-script text-primary text-lg leading-none">Undangan Digital</p>
              <p className="text-muted truncate text-[0.7rem]">{coupleTitle}</p>
            </Link>
            <form action={logoutAction}>
              <button type="submit" className="text-muted text-xs font-medium">
                Keluar
              </button>
            </form>
          </header>

          <main className="px-4 py-5 md:px-6 md:py-6">{children}</main>
        </div>
      </div>

      <nav
        aria-label="Navigasi undangan"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/95 px-1 pt-1 backdrop-blur md:hidden"
      >
        <ul className="flex items-stretch justify-between">
          {NAV.map((item) => {
            const active = isActive(item.segment);
            return (
              <li key={item.label} className="flex-1">
                <Link
                  href={`${base}${item.segment}`}
                  aria-current={active ? 'page' : undefined}
                  data-testid={`tab-${item.label.toLowerCase()}`}
                  className={cn(
                    'flex flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[0.6rem] font-medium',
                    active ? 'text-primary' : 'text-muted',
                  )}
                >
                  <span
                    className={cn(
                      'grid h-8 w-8 place-items-center rounded-full',
                      active && 'bg-gradient-to-br from-[#e11d48] to-[#fb7185] text-white',
                    )}
                  >
                    <NavIcon name={item.icon} className="h-4 w-4" />
                  </span>
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
