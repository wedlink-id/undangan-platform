import { describe, expect, it } from 'vitest';
import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';
import {
  assetIssues,
  buildReport,
  contrastIssues,
  distinctnessIssues,
  familySignature,
  manifestIssues,
} from '@/lib/themes/check';

const tokens = (primary = '#111111', bg = '#ffffff', muted = '#555555'): ThemeTokens => ({
  colors: { bg, surface: '#ffffff', primary, accent: '#888888', text: '#111111', muted },
  fonts: { display: FONT_STACKS.playfair, body: FONT_STACKS.inter, script: FONT_STACKS.playfair },
  radius: '8px',
  motion: { intensity: 'medium', ease: 'ease' },
});

function manifest(patch: Partial<ThemeManifest> = {}): ThemeManifest {
  return {
    slug: 'tema-a',
    name: 'Tema A',
    description: 'uji',
    category: ['modern'],
    tier: 'basic',
    palette: ['#111111'],
    supports: ['cover', 'hero'],
    defaultTokens: tokens(),
    previewImage: '/themes/tema-a/thumbnail.webp',
    opening: 'fade',
    family: 'keluarga-a',
    colorways: [{ id: 'default', name: 'Default', swatches: ['#111111'], tokens: tokens() }],
    layouts: { hero: ['hero-full', 'hero-split'] },
    tags: ['uji'],
    releasedAt: '2026-01-01',
    flexible: true,
    eventTypes: ['pernikahan'],
    ornamentKind: 'none',
    motionSignature: 'line-draw',
    ...patch,
  };
}

describe('kontras varian warna', () => {
  it('lolos untuk palet kontras tinggi', () => {
    expect(contrastIssues(manifest())).toEqual([]);
  });

  it('menolak varian dengan teks redup terlalu pudar', () => {
    const issues = contrastIssues(
      manifest({
        colorways: [
          {
            id: 'pudar',
            name: 'Pudar',
            swatches: ['#cccccc'],
            tokens: tokens('#222222', '#ffffff', '#bbbbbb'),
          },
        ],
      }),
    );
    expect(issues.some((issue) => issue.code === 'contrast')).toBe(true);
    expect(issues[0]?.message).toContain('Kontras');
  });

  it('menolak manifest tanpa varian sama sekali', () => {
    const issues = contrastIssues(manifest({ colorways: [] }));
    expect(issues[0]?.code).toBe('no_colorway');
  });
});

describe('aturan berbeda antar keluarga (docs/19 §B)', () => {
  it('gagal bila dua keluarga sama di ≥3 atribut', () => {
    const a = manifest({ slug: 'a', family: 'keluarga-a' });
    const b = manifest({ slug: 'b', family: 'keluarga-b' });
    // Sama pada opening, font, ornamen, gerak, tata letak = 5 atribut.
    const issues = distinctnessIssues([a, b]);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.code).toBe('family_not_distinct');
  });

  it('lolos bila hanya ≤2 atribut yang sama', () => {
    const a = manifest({ slug: 'a', family: 'keluarga-a' });
    const b = manifest({
      slug: 'b',
      family: 'keluarga-b',
      opening: 'door',
      ornamentKind: 'floral',
      motionSignature: 'petals',
      layouts: { hero: ['hero-framed'] },
    });
    expect(distinctnessIssues([a, b])).toEqual([]);
  });

  it('varian dalam keluarga yang sama tidak dibandingkan', () => {
    const a = manifest({ slug: 'a', family: 'keluarga-a' });
    const b = manifest({ slug: 'a-varian', family: 'keluarga-a' });
    expect(distinctnessIssues([a, b])).toEqual([]);
  });

  it('signature memakai atribut yang stabil', () => {
    expect(familySignature(manifest())).toEqual({
      opening: 'fade',
      fontPair: `${FONT_STACKS.playfair}|${FONT_STACKS.inter}`,
      ornament: 'none',
      motion: 'line-draw',
      layouts: 'hero:hero-full',
    });
  });
});

describe('kelengkapan manifest', () => {
  it('menandai keluarga kosong dan varian duplikat sebagai error', () => {
    const issues = manifestIssues(
      manifest({
        family: '',
        colorways: [
          { id: 'x', name: 'X', swatches: [], tokens: tokens() },
          { id: 'x', name: 'X2', swatches: [], tokens: tokens() },
        ],
      }),
    );
    expect(issues.map((issue) => issue.code)).toContain('family_missing');
    expect(issues.map((issue) => issue.code)).toContain('colorway_duplicate');
  });

  it('memberi peringatan untuk preset tata letak tak dikenal & tag kosong', () => {
    const issues = manifestIssues(manifest({ tags: [], layouts: { hero: ['hero-tidak-ada'] } }));
    expect(issues.find((issue) => issue.code === 'layout_unknown')?.severity).toBe('warning');
    expect(issues.find((issue) => issue.code === 'tags_missing')?.severity).toBe('warning');
  });
});

describe('kelengkapan aset', () => {
  it('mockup yang dideklarasikan tapi tidak ada = error, preview hilang = peringatan', () => {
    const issues = assetIssues(
      manifest({
        mockups: [{ colorwayId: 'default', images: ['/themes/tema-a/mockups/default.webp'] }],
      }),
      () => false,
    );
    expect(issues.find((issue) => issue.code === 'mockup_missing')?.severity).toBe('error');
    expect(issues.find((issue) => issue.code === 'preview_missing')?.severity).toBe('warning');
  });

  it('laporan menghitung error & peringatan', () => {
    const report = buildReport(
      [manifest()],
      [{ severity: 'error', code: 'manual', theme: 'uji', message: 'contoh' }],
    );
    expect(report.themes).toBe(1);
    expect(report.errors).toBe(1);
    expect(report.families).toBe(1);
  });
});
