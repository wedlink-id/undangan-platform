import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

/**
 * KERANGKA KELUARGA TEMA BARU (docs/12 §6 "Pabrik Tema").
 * Salin folder ini → `src/themes/{slug}/`, lalu:
 *   1. ganti slug/nama/family/opening sesuai docs/19,
 *   2. isi 3–5 colorway (varian pertama = default),
 *   3. deklarasikan preset tata letak yang benar-benar kamu implementasikan,
 *   4. daftarkan di `src/themes/_core/registry.ts`,
 *   5. jalankan `pnpm themes:check` lalu `pnpm themes:mockups`.
 */

const baseTokens: ThemeTokens = {
  colors: {
    bg: '#faf7f4',
    surface: '#ffffff',
    primary: '#1f3d2b',
    accent: '#c9a24b',
    text: '#2d2d2d',
    muted: '#7a736a',
  },
  fonts: {
    display: FONT_STACKS.cormorant,
    body: FONT_STACKS.inter,
    script: FONT_STACKS.greatVibes,
  },
  radius: '18px',
  motion: { intensity: 'medium', ease: 'cubic-bezier(0.22, 1, 0.36, 1)' },
};

const altTokens: ThemeTokens = {
  ...baseTokens,
  colors: {
    bg: '#f4f1ea',
    surface: '#fffdf8',
    primary: '#5b1b25',
    accent: '#d4af37',
    text: '#3b2a22',
    muted: '#7c6353',
  },
};

export const manifest: ThemeManifest = {
  slug: 'template-family',
  name: 'Template Family',
  description: 'Kerangka keluarga tema baru — ganti semua nilai placeholder ini.',
  category: ['modern'],
  tier: 'basic',
  badges: [],
  palette: [baseTokens.colors.primary, baseTokens.colors.accent],
  supports: ['cover', 'hero', 'quote', 'couple', 'countdown', 'events', 'location', 'gallery'],
  defaultTokens: baseTokens,
  previewImage: '/themes/template-family/thumbnail.webp',
  opening: 'fade',

  family: 'template-family',
  colorways: [
    {
      id: 'default',
      name: 'Default',
      swatches: ['#1f3d2b', '#c9a24b', '#faf7f4'],
      tokens: baseTokens,
    },
    { id: 'alt', name: 'Alt', swatches: ['#5b1b25', '#d4af37', '#f4f1ea'], tokens: altTokens },
  ],
  layouts: {
    hero: ['hero-full', 'hero-framed', 'hero-split'],
    couple: ['couple-side', 'couple-stacked'],
    gallery: ['gallery-grid', 'gallery-masonry', 'gallery-carousel'],
  },
  tags: ['template', 'modern'],
  releasedAt: '2026-03-01',
  flexible: true,
  eventTypes: ['pernikahan'],
  ornamentKind: 'template-ornament',
  motionSignature: 'template-motion',
};
