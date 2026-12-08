import { describe, expect, it } from 'vitest';
import {
  DASHBOARD_MENUS,
  findForm,
  findMenu,
  isFormLocked,
  menuHref,
  resolveMenuState,
} from '@/lib/dashboard/menu';
import { resolveServerMenu } from '@/lib/dashboard/server';

function searchOf(query: Record<string, string>): { get: (key: string) => string | null } {
  return { get: (key) => query[key] ?? null };
}

describe('menu dashboard', () => {
  it('berisi enam menu dengan ikon dan segmen unik', () => {
    expect(DASHBOARD_MENUS).toHaveLength(6);
    const keys = DASHBOARD_MENUS.map((menu) => menu.key);
    const segments = DASHBOARD_MENUS.map((menu) => menu.segment);
    expect(new Set(keys).size).toBe(6);
    expect(new Set(segments).size).toBe(6);
  });

  it('Tamu punya 9 sub-menu sesuai docs/15 §4', () => {
    const guests = findMenu('guests');
    expect(guests?.forms.map((form) => form.key)).toEqual([
      'daftar',
      'private',
      'versi',
      'kehadiran',
      'buku-tamu',
      'meja',
      'hadiah',
      'ucapan',
      'camera',
    ]);
  });

  it('Pengaturan punya sub-menu musik, bahasa, lainnya', () => {
    expect(findMenu('settings')?.forms.map((form) => form.key)).toEqual([
      'musik',
      'bahasa',
      'lainnya',
    ]);
  });

  it('Ekstra punya empat kartu', () => {
    expect(findMenu('extras')?.forms.map((form) => form.key)).toEqual([
      'reveal',
      'domain',
      'filter-ig',
      'affiliate',
    ]);
  });

  it('fitur yang belum dibangun ditandai soon', () => {
    const soon = DASHBOARD_MENUS.flatMap((menu) => menu.forms).filter((form) => form.soon);
    expect(soon.length).toBeGreaterThanOrEqual(5);
    for (const form of soon) expect(form.soon).toBe(true);
  });

  it('isFormLocked mengikuti tingkat paket', () => {
    const versi = findMenu('guests')?.forms.find((form) => form.key === 'versi');
    const privateForm = findMenu('guests')?.forms.find((form) => form.key === 'private');
    const daftar = findMenu('guests')?.forms.find((form) => form.key === 'daftar');
    expect(versi && isFormLocked(versi, 'luxury')).toBe(false);
    expect(versi && isFormLocked(versi, 'eksklusif')).toBe(true);
    expect(privateForm && isFormLocked(privateForm, 'premium')).toBe(false);
    expect(privateForm && isFormLocked(privateForm, 'basic')).toBe(true);
    expect(daftar && isFormLocked(daftar, 'basic')).toBe(false);
  });

  it('findForm jatuh ke sub-menu pertama bila form tidak dikenal', () => {
    const menu = findMenu('settings');
    expect(menu && findForm(menu, 'entah').key).toBe('musik');
    expect(menu && findForm(menu, 'bahasa').key).toBe('bahasa');
  });

  it('resolveMenuState membaca rute lama dan URL state baru', () => {
    const fromRoute = resolveMenuState('/configuration/abc/guests', searchOf({}), 'abc');
    expect(fromRoute.menu.key).toBe('guests');
    expect(fromRoute.form.key).toBe('daftar');
    expect(fromRoute.basePath).toBe('/configuration/abc');

    const fromQuery = resolveMenuState(
      '/configuration/abc',
      searchOf({ menu: 'appearance', form: 'advanced' }),
      'abc',
    );
    expect(fromQuery.menu.key).toBe('appearance');
    expect(fromQuery.form.key).toBe('advanced');

    const fallback = resolveMenuState('/configuration/abc', searchOf({}), 'abc');
    expect(fallback.menu.key).toBe('dashboard');
  });

  it('menuHref menyusun URL state yang bisa dibagikan', () => {
    expect(menuHref('/configuration/abc', 'guests', 'kehadiran')).toBe(
      '/configuration/abc?menu=guests&form=kehadiran',
    );
    expect(menuHref('/configuration/abc', 'appearance', 'content', { route: 'content' })).toBe(
      '/configuration/abc/content',
    );
  });

  it('resolveServerMenu memakai default menu dashboard', () => {
    expect(resolveServerMenu({}).menu.key).toBe('dashboard');
    const guests = resolveServerMenu({ menu: 'guests', form: 'hadiah' });
    expect(guests.menu.key).toBe('guests');
    expect(guests.form.key).toBe('hadiah');
  });
});
