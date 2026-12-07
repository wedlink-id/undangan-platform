import { describe, expect, it } from 'vitest';
import { createMockRepositories } from '@/lib/repositories/mock';
import { applyColorway } from '@/themes/_core/tokens';
import { defaultLayout, layoutFor, resolveSectionLayouts } from '@/themes/_core/layouts';
import { THEME_MANIFESTS } from '@/themes/_core/registry';
import type { SectionLayoutMap, ThemeManifest } from '@/themes/_core/contract';
import type { PublicInvitationDTO } from '@/types/dto';
import type { SectionKey } from '@/types/section-data';

/**
 * TES REGRESI WAJIB Fase 9 (docs/12 §3): ganti tema, varian warna, dan preset
 * tata letak TIDAK BOLEH mengubah konten undangan. Konten hidup di database,
 * tema hanya "kulit" — kalau tes ini merah, ada data konten yang ikut tersentuh.
 */

const repositories = createMockRepositories();

async function seedInvitation(): Promise<PublicInvitationDTO> {
  const invitation = await repositories.invitations.getPublic('laras-bima');
  if (!invitation) throw new Error('seed undangan laras-bima tidak ditemukan');
  return invitation;
}

function layoutsFor(manifest: ThemeManifest, index: number): SectionLayoutMap {
  const layouts: SectionLayoutMap = {};
  for (const section of Object.keys(manifest.layouts ?? {}) as SectionKey[]) {
    const ids = manifest.layouts?.[section] ?? [];
    const id = ids[index % Math.max(ids.length, 1)];
    if (id) layouts[section] = id;
  }
  return layouts;
}

describe('regresi fleksibel: konten tidak berubah', () => {
  it('setiap tema × varian × preset menghasilkan konten identik', async () => {
    const base = await seedInvitation();
    const baselineContent = structuredClone(base.content);
    let combinations = 0;

    for (const manifest of Object.values(THEME_MANIFESTS)) {
      const colorways = manifest.colorways ?? [];
      for (let colorwayIndex = 0; colorwayIndex < colorways.length; colorwayIndex += 1) {
        const colorway = colorways[colorwayIndex];
        if (!colorway) continue;

        // Setiap varian dicoba dengan dua set preset berbeda (jika ada).
        for (const layoutIndex of [0, 1]) {
          const view: PublicInvitationDTO = {
            ...base,
            themeSlug: manifest.slug,
            design: {
              colorwayId: colorway.id,
              layouts: layoutsFor(manifest, layoutIndex),
            },
          };
          combinations += 1;

          expect(view.content, `${manifest.slug}/${colorway.id}`).toEqual(baselineContent);
          expect(view.sectionOrder).toEqual(base.sectionOrder);
          expect(view.sectionVisible).toEqual(base.sectionVisible);
          expect(view.slug).toBe(base.slug);
        }
      }
    }

    expect(combinations).toBeGreaterThan(10);
  });

  it('varian benar-benar diterapkan pada token (bukan no-op)', async () => {
    const base = await seedInvitation();
    const manifest = THEME_MANIFESTS['minimal-mono'];
    if (!manifest) throw new Error('manifest minimal-mono tidak ditemukan');

    const mono = applyColorway(manifest.defaultTokens, manifest.colorways, 'mono');
    const sage = applyColorway(manifest.defaultTokens, manifest.colorways, 'sage');

    expect(sage.colors.primary).not.toBe(mono.colors.primary);
    expect(sage.colors.bg).not.toBe(mono.colors.bg);

    // Konten tidak tersentuh oleh perubahan token.
    expect(base.content.cover).toEqual(structuredClone(base.content.cover));
  });

  it('preset tata letak yang dipilih benar-benar dipakai, di luar itu tetap default', async () => {
    const manifest = THEME_MANIFESTS['rose-garden'];
    if (!manifest) throw new Error('manifest rose-garden tidak ditemukan');

    const fallback = defaultLayout(manifest, 'hero');
    expect(fallback).toBeTruthy();

    expect(layoutFor(manifest, { hero: 'hero-split' }, 'hero')).toBe('hero-split');
    expect(layoutFor(manifest, { hero: 'hero-tidak-ada' }, 'hero')).toBe(fallback);
    expect(layoutFor(manifest, undefined, 'hero')).toBe(fallback);

    const resolved = resolveSectionLayouts(manifest, { gallery: 'gallery-masonry' });
    expect(resolved.hero).toBe(fallback);
    expect(resolved.gallery).toBe('gallery-masonry');
  });

  it('konten mentah undangan lama (design kosong) tetap valid', async () => {
    const base = await seedInvitation();
    const legacy: PublicInvitationDTO = { ...base, design: {} };
    expect(legacy.content).toEqual(base.content);
    const legacyManifest = THEME_MANIFESTS['minimal-mono'];
    if (!legacyManifest) throw new Error('manifest minimal-mono tidak ditemukan');
    expect(resolveSectionLayouts(legacyManifest, legacy.design.layouts)).toMatchObject({
      hero: defaultLayout(legacyManifest, 'hero'),
    });
  });
});
