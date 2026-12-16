'use client';

import Link from 'next/link';
import { getTranslator } from '@/lib/i18n';
import {
  isFormLocked,
  menuHref,
  planLabelOf,
  type MenuDefinition,
  type SubMenuItem,
} from '@/lib/dashboard/menu';
import type { PlanTier } from '@/types/dto';
import { cn } from '@/lib/utils';

const t = getTranslator('id');

/**
 * Panel sub-menu kolom kedua (docs/15 §1). Sub-menu yang belum dibangun tampil
 * dengan badge "Segera hadir" tanpa tautan mati; yang terkunci paket menampilkan
 * paket minimumnya.
 */
export function SubMenu({
  menu,
  activeFormKey,
  plan,
  basePath,
}: {
  menu: MenuDefinition;
  activeFormKey: string;
  plan: PlanTier;
  basePath: string;
}) {
  if (menu.forms.length === 0) return null;

  return (
    <nav
      aria-label={t(menu.labelKey as never)}
      data-testid="dashboard-submenu"
      className="space-y-1"
    >
      <p className="text-muted px-2 pb-1 text-[0.55rem] tracking-[0.18em] uppercase">
        {t(menu.labelKey as never)}
      </p>
      <ul className="space-y-0.5">
        {menu.forms.map((form) => {
          const locked = isFormLocked(form, plan);
          const active = form.key === activeFormKey;
          const href = menuHref(basePath, menu.key, form.key, { route: form.route });
          const badge = form.soon
            ? t('dash.guests.soon')
            : locked
              ? planLabelOf(form.minPlan as PlanTier)
              : null;

          return (
            <li key={form.key}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                data-testid={`submenu-${form.key}`}
                data-soon={form.soon ? 'true' : undefined}
                data-locked={locked ? 'true' : undefined}
                className={cn(
                  'flex min-h-11 items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-[0.78rem] transition-colors',
                  active
                    ? 'bg-[#e11d48]/10 font-semibold text-[#be123c]'
                    : 'text-ink/75 hover:bg-black/[0.04]',
                )}
              >
                <span className="truncate">{t(form.labelKey as never)}</span>
                {badge ? (
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-1.5 py-0.5 text-[0.5rem] font-semibold tracking-wide uppercase',
                      form.soon ? 'text-ink/75 bg-black/[0.06]' : 'bg-amber-100 text-amber-800',
                    )}
                  >
                    {locked && !form.soon ? `🔒 ${badge}` : badge}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function formLabel(form: SubMenuItem): string {
  return t(form.labelKey as never);
}
