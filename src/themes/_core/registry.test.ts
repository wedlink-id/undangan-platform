import { describe, expect, it } from 'vitest';
import {
  THEME_ALIASES,
  THEME_MANIFESTS,
  THEME_SLUGS,
  DEFAULT_THEME_SLUG,
  getThemeManifest,
  hasTheme,
  loadTheme,
  normalizeThemeSlug,
} from '@/themes/_core/registry';
import { resolveSections } from '@/themes/_core/sections';
import type { SectionComponent, ThemeSections } from '@/themes/_core/contract';
import { sharedSections } from '@/themes/_shared';
import { DEFAULT_SECTION_ORDER, SECTION_KEYS } from '@/types/section-data';
import { createMockRepositories } from '@/lib/repositories/mock';
import { CLIENT_ID, INVITATION_ID } from '@/lib/repositories/mock/data';

const dummy = (() => null) as unknown as SectionComponent<'hero'>;

function luminance(hex: string): number {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  const light = values[0] ?? 0;
  const dark = values[1] ?? 0;
  return (light + 0.05) / (dark + 0.05);
}

describe('registry tema', () => {
  it('dua belas keluarga terdaftar (docs/12 adendum)', () => {
    expect(THEME_SLUGS.sort()).toEqual([
      'bali-ornament',
      'beach-sunset',
      'dark-moody',
      'islami-geometric',
      'javanese-batik',
      'korean-polaroid',
      'minimal-mono',
      'rose-garden',
      'royal-gold',
      'rustic-wood',
      'starry-night',
      'vintage-letter',
    ]);
  });

  it('alias tema lama tetap hidup (burgundy-vintage → vintage-letter)', () => {
    expect(THEME_ALIASES['burgundy-vintage']).toBe('vintage-letter');
    expect(hasTheme('burgundy-vintage')).toBe(true);
    expect(normalizeThemeSlug('burgundy-vintage')).toBe('vintage-letter');
    expect(getThemeManifest('burgundy-vintage').slug).toBe('vintage-letter');
  });

  it('slug tak dikenal jatuh ke tema default', () => {
    expect(normalizeThemeSlug('tidak-ada')).toBe(DEFAULT_THEME_SLUG);
    expect(normalizeThemeSlug(undefined)).toBe(DEFAULT_THEME_SLUG);
    expect(hasTheme('rose-garden')).toBe(true);
    expect(hasTheme('belum-ada')).toBe(false);
    expect(getThemeManifest('belum-ada').slug).toBe(DEFAULT_THEME_SLUG);
  });

  it.each(THEME_SLUGS)('manifest %s valid (kategori, tier, opening, kontras)', (slug) => {
    const manifest = THEME_MANIFESTS[slug];
    expect(manifest).toBeDefined();
    if (!manifest) return;

    expect(manifest.name.length).toBeGreaterThan(2);
    expect(manifest.supports.length).toBeGreaterThan(0);
    expect(manifest.supports.every((key) => SECTION_KEYS.includes(key))).toBe(true);
    expect(['basic', 'premium', 'eksklusif', 'luxury']).toContain(manifest.tier);
    expect([
      'fade',
      'door',
      'envelope',
      'gate',
      'curtain',
      'book',
      'scroll',
      'character-select',
    ]).toContain(manifest.opening);
    expect(manifest.defaultTokens.motion.intensity).toMatch(/^(low|medium|high)$/);

    const { text, bg, primary, surface } = manifest.defaultTokens.colors;
    expect(contrast(text, bg), `kontras teks ${slug}`).toBeGreaterThanOrEqual(4.5);
    expect(contrast(text, surface), `kontras teks di kartu ${slug}`).toBeGreaterThanOrEqual(4.5);
    expect(contrast(primary, surface), `kontras tombol ${slug}`).toBeGreaterThanOrEqual(3);
  });

  it('memuat modul tema secara lazy dan menyediakan cover', async () => {
    for (const slug of THEME_SLUGS) {
      const theme = await loadTheme(slug);
      expect(theme.manifest.slug).toBe(slug);
      expect(theme.sections.cover, `${slug} wajib punya cover`).toBeTruthy();
      expect(theme.tokens).toEqual(theme.manifest.defaultTokens);
    }
  });
});

describe('ganti tema: konten tetap, section tidak didukung fallback ke _shared', () => {
  it('theme_slug berubah tanpa menyentuh konten undangan', async () => {
    const repo = createMockRepositories();
    const actor = { id: CLIENT_ID, role: 'client' as const };
    const before = await repo.invitations.get(actor, INVITATION_ID);
    expect(before).not.toBeNull();

    await repo.invitations.updateTheme(actor, INVITATION_ID, 'vintage-letter');
    const after = await repo.invitations.get(actor, INVITATION_ID);

    expect(after?.themeSlug).toBe('vintage-letter');
    expect(after?.content).toEqual(before?.content);
    expect(after?.content.couple.bride.name).toBe('Laras');
  });

  it.each(THEME_SLUGS)('section %s yang tidak didukung tetap dirender dari _shared', (slug) => {
    const manifest = THEME_MANIFESTS[slug];
    expect(manifest).toBeDefined();
    if (!manifest) return;

    const themeSections: ThemeSections = Object.fromEntries(
      manifest.supports.map((key) => [key, dummy]),
    ) as ThemeSections;

    const resolved = resolveSections({
      order: DEFAULT_SECTION_ORDER,
      visible: {},
      themeSections,
      sharedSections,
    });

    expect(resolved).toHaveLength(SECTION_KEYS.length);
    for (const section of resolved) {
      const expectedSource = manifest.supports.includes(section.key) ? 'theme' : 'shared';
      expect(section.source, `${slug}:${section.key}`).toBe(expectedSource);
    }
  });

  it('section yang disembunyikan tidak dirender pada tema mana pun', () => {
    for (const slug of THEME_SLUGS) {
      const manifest = THEME_MANIFESTS[slug];
      const themeSections: ThemeSections = Object.fromEntries(
        (manifest?.supports ?? []).map((key) => [key, dummy]),
      ) as ThemeSections;

      const resolved = resolveSections({
        order: DEFAULT_SECTION_ORDER,
        visible: { gift: false },
        themeSections,
        sharedSections,
      });

      expect(resolved.some((section) => section.key === 'gift')).toBe(false);
    }
  });
});
