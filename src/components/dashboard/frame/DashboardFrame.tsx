'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { logoutAction } from '@/app/(auth)/actions';
import { NavIcon } from '@/components/dashboard/icons';
import { DashboardAssistant } from '@/components/dashboard/assistant/DashboardAssistant';
import { DashboardTour } from '@/components/dashboard/assistant/DashboardTour';
import { HeaderActions } from '@/components/dashboard/frame/HeaderActions';
import { ProgressRing } from '@/components/dashboard/frame/ProgressRing';
import { SaveBar } from '@/components/dashboard/frame/SaveBar';
import { StatusBadge } from '@/components/dashboard/frame/StatusBadge';
import { SubMenu } from '@/components/dashboard/frame/SubMenu';
import { MobilePreview } from '@/components/preview/MobilePreview';
import { PreviewPanel } from '@/components/preview/PreviewPanel';
import { DASHBOARD_MENUS, menuHref, resolveMenuState } from '@/lib/dashboard/menu';
import { useMediaQuery } from '@/lib/hooks/use-media-query';
import { getTranslator } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { InvitationStatusKind } from '@/lib/invitations/draft';
import type { PlanTier } from '@/types/dto';

const t = getTranslator('id');

/** Menu yang memang perlu live preview di kolom kanan (docs/15 §1). */
const PREVIEW_MENUS = new Set(['dashboard', 'appearance', 'settings']);

/** Test id lama (label Indonesia) tetap dipakai agar tes & tautan tidak patah. */
const MENU_SLUG: Record<string, string> = {
  dashboard: 'dasbor',
  appearance: 'tampilan',
  guests: 'tamu',
  settings: 'pengaturan',
  extras: 'ekstra',
  help: 'bantuan',
};

export interface DashboardFrameProps {
  invitationId: string;
  /** Akun yang sedang masuk (status tur & asisten disimpan per akun). */
  userId: string;
  slug: string;
  coupleTitle: string;
  plan: PlanTier;
  planLabel: string;
  statusKind: InvitationStatusKind;
  progress: { done: number; total: number; percent: number };
  publicUrl: string;
  createdAt: string;
  updatedAt: string;
  groupCount: number;
  children: ReactNode;
}

/**
 * Kerangka global dashboard (docs/15 §1): header mengambang, sidebar ikon
 * dengan cincin progres + tombol Aktifkan, panel sub-menu kolom kedua, panel
 * kerja dengan bilah simpan di bawah, live preview kanan, dan bottom tab bar
 * di HP. Menu aktif diambil dari `?menu=` (URL bisa dibagikan) atau dari
 * segmen rute lama agar tautan lama tetap bekerja.
 */
export function DashboardFrame({
  invitationId,
  userId,
  slug,
  coupleTitle,
  plan,
  planLabel,
  statusKind,
  progress,
  publicUrl,
  createdAt,
  updatedAt,
  groupCount,
  children,
}: DashboardFrameProps) {
  const pathname = usePathname();
  const search = useSearchParams();
  const { menu, form, basePath } = resolveMenuState(pathname, search, invitationId);
  const preview = PREVIEW_MENUS.has(menu.key);
  const isDesktop = useMediaQuery('(min-width: 1280px)');
  const sectionLabel =
    menu.forms.length > 0 ? t(form.labelKey as never) : t(menu.labelKey as never);
  const draftBased = ['appearance', 'dashboard'].includes(menu.key) && form.key !== 'advanced';

  return (
    <div className="min-h-dvh bg-[#f6f1f3]">
      <a
        href="#konten-dashboard"
        className="focus:bg-primary sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:px-3 focus:py-2 focus:text-white"
      >
        {t('site.nav.skipToContent')}
      </a>

      {/* Header mengambang */}
      <header data-testid="dashboard-header" className="sticky top-0 z-40 px-2 pt-2 sm:px-3">
        <div className="mx-auto flex w-full max-w-[1500px] items-center gap-2 rounded-2xl border border-black/5 bg-white/90 px-2 py-2 shadow-[0_18px_40px_-34px_rgba(0,0,0,0.6)] backdrop-blur sm:px-3">
          <Link
            href="/configuration"
            aria-label={t('dash.header.back')}
            data-testid="header-back"
            className="text-ink/70 grid size-11 shrink-0 place-items-center rounded-full border border-black/10 text-sm"
          >
            <span aria-hidden="true">←</span>
          </Link>

          <div className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="hidden size-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#e11d48] to-[#fb7185] text-sm text-white sm:grid"
            >
              ♥
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-xs font-semibold sm:text-sm">{coupleTitle}</p>
                <StatusBadge kind={statusKind} />
              </div>
              <p className="text-muted truncate text-[0.6rem]">
                /{slug} · {planLabel}
              </p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <HeaderActions
              publicUrl={publicUrl}
              coupleTitle={coupleTitle}
              plan={plan}
              createdAt={createdAt}
              updatedAt={updatedAt}
              groupCount={groupCount}
            />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1500px] gap-0">
        {/* Sidebar ikon */}
        <aside
          aria-label={t('dash.menu.dashboard')}
          className="sticky top-[4.75rem] hidden h-[calc(100dvh-5.5rem)] w-[84px] shrink-0 flex-col items-center px-1 py-3 md:flex"
        >
          <nav className="flex w-full flex-1 flex-col items-center gap-1">
            {DASHBOARD_MENUS.map((item) => {
              const active = item.key === menu.key;
              return (
                <Link
                  key={item.key}
                  href={menuHref(basePath, item.key)}
                  aria-current={active ? 'page' : undefined}
                  data-testid={`nav-${MENU_SLUG[item.key]}`}
                  title={t(item.labelKey as never)}
                  className={cn(
                    'flex w-[68px] flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[0.55rem] font-medium transition-colors',
                    active
                      ? 'bg-gradient-to-b from-[#e11d48] to-[#fb7185] text-white shadow-sm'
                      : 'text-ink/70 hover:bg-black/[0.04]',
                  )}
                >
                  <NavIcon name={item.icon} className="h-4.5 w-4.5" />
                  <span className="leading-none">{t(item.labelKey as never)}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-2 w-full rounded-2xl bg-white/80 px-2 py-2">
            <ProgressRing
              done={progress.done}
              total={progress.total}
              percent={progress.percent}
              label={t('dash.header.preparation')}
            />
            <Link
              href={`${basePath}/activate`}
              data-testid="rail-activate"
              className="mt-2 block rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-2 py-1.5 text-center text-[0.62rem] font-semibold text-white"
            >
              {t('dash.header.activate')}
            </Link>
            <form action={logoutAction} className="mt-1">
              <button
                type="submit"
                className="text-muted inline-flex min-h-11 w-full items-center justify-center rounded-lg text-[0.6rem] font-medium hover:bg-black/[0.04]"
              >
                Keluar
              </button>
            </form>
          </div>
        </aside>

        {/* Panel sub-menu kolom kedua */}
        {menu.forms.length > 0 ? (
          <aside
            aria-label={t(menu.labelKey as never)}
            className="sticky top-[4.75rem] hidden h-[calc(100dvh-5.5rem)] w-[200px] shrink-0 overflow-y-auto px-1 py-3 lg:block"
          >
            <SubMenu menu={menu} activeFormKey={form.key} plan={plan} basePath={basePath} />
          </aside>
        ) : null}

        {/* Panel kerja */}
        <main id="konten-dashboard" className="min-w-0 flex-1 px-2 pt-3 pb-24 sm:px-3 md:pb-6">
          <div className="mb-2 flex items-center justify-between gap-2 lg:hidden">
            <nav aria-label={t(menu.labelKey as never)} className="flex gap-1 overflow-x-auto pb-1">
              {DASHBOARD_MENUS.map((item) => {
                const active = item.key === menu.key;
                return (
                  <Link
                    key={item.key}
                    href={menuHref(basePath, item.key)}
                    aria-current={active ? 'page' : undefined}
                    data-testid={`pill-${MENU_SLUG[item.key]}`}
                    className={cn(
                      'inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-[0.7rem] font-medium',
                      active ? 'bg-[#e11d48] text-white' : 'text-ink/70 bg-white',
                    )}
                  >
                    {t(item.labelKey as never)}
                  </Link>
                );
              })}
            </nav>
            <div className="shrink-0">
              <MobilePreview invitationId={invitationId} />
            </div>
          </div>

          {menu.forms.length > 0 ? (
            <div className="mb-2 flex gap-1 overflow-x-auto pb-1 lg:hidden">
              {menu.forms.map((item) => {
                const active = item.key === form.key;
                return (
                  <Link
                    key={item.key}
                    href={menuHref(basePath, menu.key, item.key, { route: item.route })}
                    aria-current={active ? 'page' : undefined}
                    data-soon={item.soon ? 'true' : undefined}
                    className={cn(
                      'inline-flex min-h-11 shrink-0 items-center rounded-full border px-2.5 text-[0.62rem] font-medium',
                      active
                        ? 'border-[#e11d48]/30 bg-[#e11d48]/10 text-[#be123c]'
                        : 'text-ink/70 border-black/10 bg-white/70',
                    )}
                  >
                    {t(item.labelKey as never)}
                  </Link>
                );
              })}
            </div>
          ) : null}

          <div className={preview ? 'xl:grid xl:grid-cols-[minmax(0,1fr)_400px] xl:gap-4' : ''}>
            <div className="min-w-0">
              {children}
              <SaveBar sectionLabel={sectionLabel} draftBased={draftBased} />
            </div>

            {preview && isDesktop ? (
              <aside className="mt-4 xl:mt-0">
                <div className="sticky top-[4.75rem]">
                  <PreviewPanel invitationId={invitationId} />
                </div>
              </aside>
            ) : null}
          </div>
        </main>
      </div>

      {/* Bottom tab bar (HP) */}
      <nav
        aria-label={t('dash.menu.dashboard')}
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/95 px-1 pt-1 backdrop-blur md:hidden"
      >
        <ul className="flex items-stretch justify-between">
          {DASHBOARD_MENUS.map((item) => {
            const active = item.key === menu.key;
            return (
              <li key={item.key} className="flex-1">
                <Link
                  href={menuHref(basePath, item.key)}
                  aria-current={active ? 'page' : undefined}
                  data-testid={`tab-${MENU_SLUG[item.key]}`}
                  className={cn(
                    'flex flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[0.58rem] font-medium',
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
                  {t(item.labelKey as never)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <DashboardTour userId={userId} autoStart={menu.key === 'dashboard'} />
      <DashboardAssistant
        invitationId={invitationId}
        userId={userId}
        menuKey={menu.key}
        formKey={form.key}
      />
    </div>
  );
}
