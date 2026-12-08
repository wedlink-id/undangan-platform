import type { PlanTier } from '@/types/dto';
import type { IconName } from '@/components/dashboard/icons';

/**
 * Struktur menu dashboard (docs/15 §1). Dipakai sidebar, panel sub-menu kolom
 * kedua, bottom tab bar mobile, dan bilah bawah — satu sumber supaya URL state
 * (`?menu=&form=`) selalu cocok dengan yang tampil.
 */

export const PLAN_ORDER: readonly PlanTier[] = ['basic', 'premium', 'eksklusif', 'luxury'];

export function planRank(plan: PlanTier): number {
  return PLAN_ORDER.indexOf(plan);
}

export interface SubMenuItem {
  key: string;
  /** Kunci i18n label (`dash.form.*`). */
  labelKey: string;
  /** Fitur yang belum dibangun: tampil dengan badge "Segera hadir", tanpa tautan mati. */
  soon?: boolean;
  /** Paket minimum agar sub-menu bisa dibuka. */
  minPlan?: PlanTier;
  /** Rute khusus bila sub-menu bukan form di halaman menu ini. */
  route?: string;
}

export interface MenuDefinition {
  /** `?menu=` di URL dan segmen rute lama (`/configuration/{id}/{segment}`). */
  key: MenuKey;
  segment: string;
  labelKey: string;
  icon: IconName;
  forms: SubMenuItem[];
}

export type MenuKey = 'dashboard' | 'appearance' | 'guests' | 'settings' | 'extras' | 'help';

export const DASHBOARD_MENUS: readonly MenuDefinition[] = [
  {
    key: 'dashboard',
    segment: '',
    labelKey: 'dash.menu.dashboard',
    icon: 'home',
    forms: [],
  },
  {
    key: 'appearance',
    segment: 'appearance',
    labelKey: 'dash.menu.appearance',
    icon: 'palette',
    forms: [
      { key: 'design', labelKey: 'dash.form.design' },
      { key: 'edit', labelKey: 'dash.form.edit' },
      { key: 'advanced', labelKey: 'dash.form.advanced' },
      { key: 'content', labelKey: 'dash.form.content', route: 'content' },
      { key: 'gallery', labelKey: 'dash.form.gallery', route: 'gallery' },
    ],
  },
  {
    key: 'guests',
    segment: 'guests',
    labelKey: 'dash.menu.guests',
    icon: 'users',
    forms: [
      { key: 'daftar', labelKey: 'dash.form.daftar' },
      { key: 'private', labelKey: 'dash.form.private', minPlan: 'premium' },
      { key: 'versi', labelKey: 'dash.form.versi', minPlan: 'luxury' },
      { key: 'kehadiran', labelKey: 'dash.form.kehadiran' },
      { key: 'buku-tamu', labelKey: 'dash.form.buku-tamu', soon: true },
      { key: 'meja', labelKey: 'dash.form.meja', minPlan: 'luxury', soon: true },
      { key: 'hadiah', labelKey: 'dash.form.hadiah' },
      { key: 'ucapan', labelKey: 'dash.form.ucapan', route: 'wishes' },
      { key: 'camera', labelKey: 'dash.form.camera', minPlan: 'luxury', soon: true },
    ],
  },
  {
    key: 'settings',
    segment: 'settings',
    labelKey: 'dash.menu.settings',
    icon: 'settings',
    forms: [
      { key: 'musik', labelKey: 'dash.form.musik' },
      { key: 'bahasa', labelKey: 'dash.form.bahasa' },
      { key: 'lainnya', labelKey: 'dash.form.lainnya' },
    ],
  },
  {
    key: 'extras',
    segment: 'extras',
    labelKey: 'dash.menu.extras',
    icon: 'sparkles',
    forms: [
      { key: 'reveal', labelKey: 'dash.form.reveal', soon: true },
      { key: 'domain', labelKey: 'dash.form.domain', minPlan: 'luxury', soon: true },
      { key: 'filter-ig', labelKey: 'dash.form.filter-ig', soon: true },
      { key: 'affiliate', labelKey: 'dash.form.affiliate', soon: true },
    ],
  },
  {
    key: 'help',
    segment: 'help',
    labelKey: 'dash.menu.help',
    icon: 'help',
    forms: [
      { key: 'faq', labelKey: 'dash.form.faq' },
      { key: 'panduan', labelKey: 'dash.form.panduan' },
      { key: 'lapor', labelKey: 'dash.form.lapor' },
    ],
  },
];

/** Menu pertama yang punya sub-menu dipakai sebagai nilai default `?menu=`. */
export const DEFAULT_FORM: Record<MenuKey, string | null> = {
  dashboard: null,
  appearance: 'design',
  guests: 'daftar',
  settings: 'musik',
  extras: 'reveal',
  help: 'faq',
};

export function findMenu(key: string | null | undefined): MenuDefinition | undefined {
  if (!key) return undefined;
  return DASHBOARD_MENUS.find((menu) => menu.key === key);
}

export function findForm(menu: MenuDefinition, form: string | null | undefined): SubMenuItem {
  const fallbackKey = DEFAULT_FORM[menu.key];
  return (
    menu.forms.find((item) => item.key === (form ?? fallbackKey)) ??
    menu.forms.find((item) => item.key === fallbackKey) ??
    menu.forms[0] ?? { key: 'default', labelKey: menu.labelKey }
  );
}

/** Sub-menu terkunci bila paket undangan di bawah `minPlan`. */
export function isFormLocked(form: SubMenuItem, plan: PlanTier): boolean {
  if (!form.minPlan) return false;
  return planRank(plan) < planRank(form.minPlan);
}

export function planLabelOf(plan: PlanTier): string {
  const labels: Record<PlanTier, string> = {
    basic: 'Basic',
    premium: 'Premium',
    eksklusif: 'Eksklusif',
    luxury: 'Luxury',
  };
  return labels[plan];
}

/**
 * Derive menu + form dari pathname lama (`/configuration/{id}/guests`) atau
 * URL state baru (`/configuration/{id}?menu=guests&form=private`).
 */
export function resolveMenuState(
  pathname: string,
  search: { get: (key: string) => string | null },
  invitationId: string,
): { menu: MenuDefinition; form: SubMenuItem; basePath: string } {
  const basePath = `/configuration/${invitationId}`;
  const rest = pathname.startsWith(basePath) ? pathname.slice(basePath.length) : '';
  const segment = rest.split('/').filter(Boolean)[0] ?? '';

  const fromSegment = DASHBOARD_MENUS.find(
    (menu) => menu.segment !== '' && menu.segment === segment,
  );
  const menu =
    findMenu(search.get('menu')) ?? fromSegment ?? (findMenu('dashboard') as MenuDefinition);

  return { menu, form: findForm(menu, search.get('form')), basePath };
}

/** URL kanonik untuk sebuah menu/form (dipakai sidebar, tab, dan bilah bawah). */
export function menuHref(
  basePath: string,
  menu: MenuKey,
  form?: string | null,
  options?: { route?: string },
): string {
  if (options?.route) return `${basePath}/${options.route}`;
  const params = new URLSearchParams({ menu });
  if (form) params.set('form', form);
  return `${basePath}?${params.toString()}`;
}
