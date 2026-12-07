import { describe, expect, it } from 'vitest';
import type { SectionComponent, ThemeSections } from '@/themes/_core/contract';
import {
  bodySections,
  coverSection,
  isSectionVisible,
  resolveSections,
  sanitizeSectionOrder,
} from '@/themes/_core/sections';
import { DEFAULT_SECTION_ORDER, SECTION_KEYS } from '@/types/section-data';

const heroDummy = (() => null) as unknown as SectionComponent<'hero'>;
const giftDummy = (() => null) as unknown as SectionComponent<'gift'>;
const coverDummy = (() => null) as unknown as SectionComponent<'cover'>;
const shared: ThemeSections = { hero: heroDummy, gift: giftDummy, cover: coverDummy };

describe('sanitizeSectionOrder', () => {
  it('memakai urutan default bila kosong', () => {
    expect(sanitizeSectionOrder([])).toEqual([...DEFAULT_SECTION_ORDER]);
    expect(sanitizeSectionOrder(null)).toEqual([...DEFAULT_SECTION_ORDER]);
  });

  it('membuang key asing, duplikat, dan mempertahankan urutan pemilik', () => {
    expect(sanitizeSectionOrder(['gift', 'hero', 'gift', 'bukan-section', 'closing'])).toEqual([
      'gift',
      'hero',
      'closing',
    ]);
  });
});

describe('isSectionVisible', () => {
  it('hanya false yang menyembunyikan section', () => {
    expect(isSectionVisible('gift', { gift: false })).toBe(false);
    expect(isSectionVisible('gift', {})).toBe(true);
    expect(isSectionVisible('gift', { gift: true })).toBe(true);
    expect(isSectionVisible('gift', undefined)).toBe(true);
  });
});

describe('resolveSections', () => {
  const theme: ThemeSections = { hero: heroDummy };

  it('memakai komponen tema bila ada, fallback ke _shared bila tidak', () => {
    const resolved = resolveSections({
      order: ['hero', 'gift'],
      visible: {},
      themeSections: theme,
      sharedSections: shared,
    });

    expect(resolved.map((section) => section.key)).toEqual(['hero', 'gift']);
    expect(resolved[0]?.source).toBe('theme');
    expect(resolved[1]?.source).toBe('shared');
  });

  it('menghormati section_visible (section terkunci tidak dirender)', () => {
    const resolved = resolveSections({
      order: ['cover', 'hero', 'gift'],
      visible: { gift: false },
      themeSections: theme,
      sharedSections: shared,
    });
    expect(resolved.map((section) => section.key)).toEqual(['cover', 'hero']);
  });

  it('memisahkan cover dari body (cover = gerbang, body = isi)', () => {
    const resolved = resolveSections({
      order: ['cover', 'hero'],
      visible: {},
      themeSections: theme,
      sharedSections: shared,
    });
    expect(coverSection(resolved)?.key).toBe('cover');
    expect(bodySections(resolved).map((section) => section.key)).toEqual(['hero']);
  });

  // Impor seluruh _shared berat (~2 detik); beri timeout lebih longgar agar
  // tidak flaky saat mesin sedang sibuk (build/e2e paralel).
  it('setiap SectionKey punya fallback di _shared', async () => {
    const { sharedSections } = await import('@/themes/_shared');
    for (const key of SECTION_KEYS) {
      expect(sharedSections[key], `section ${key} belum ada di _shared`).toBeTruthy();
    }
  }, 20_000);

  it('tema tanpa section apa pun tetap merender semua section via _shared', () => {
    const resolved = resolveSections({
      order: DEFAULT_SECTION_ORDER,
      visible: {},
      themeSections: {},
      sharedSections: shared,
    });
    // `shared` hanya punya 3 section pada test ini
    expect(resolved.every((section) => section.source === 'shared')).toBe(true);
    expect(resolved.length).toBe(3);
  });
});
