import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { SHARED_OPTIONS } from '@/themes/_core/options';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

const baseTokens: ThemeTokens = {
  colors: {
    bg: '#fafaf9',
    surface: '#ffffff',
    primary: '#111111',
    accent: '#78716c',
    text: '#1c1917',
    muted: '#78716c',
  },
  fonts: {
    display: FONT_STACKS.playfair,
    body: FONT_STACKS.inter,
    script: FONT_STACKS.playfair,
  },
  radius: '2px',
  motion: { intensity: 'low', ease: 'cubic-bezier(0.22, 1, 0.36, 1)' },
};

const sageTokens: ThemeTokens = {
  ...baseTokens,
  colors: {
    bg: '#f4f6f2',
    surface: '#ffffff',
    primary: '#526b54',
    accent: '#8a9a8b',
    text: '#1f2a22',
    muted: '#5f6f61',
  },
};

const sandTokens: ThemeTokens = {
  ...baseTokens,
  colors: {
    bg: '#faf6ef',
    surface: '#fffdf8',
    primary: '#8a6a45',
    accent: '#c4ad8c',
    text: '#2e2a24',
    muted: '#6f6557',
  },
};

const navyTokens: ThemeTokens = {
  ...baseTokens,
  colors: {
    bg: '#f5f6fa',
    surface: '#ffffff',
    primary: '#1f2a44',
    accent: '#8a94a6',
    text: '#1b2233',
    muted: '#5c6474',
  },
};

/** Keluarga "Editorial Hening" (docs/19 §1) — satu kode, tiga varian warna. */
export const manifest: ThemeManifest = {
  // Opsi tampilan yang didukung tema ini (Fase 25C, docs/21 §2).
  options: [
    SHARED_OPTIONS.coverOverlay,
    SHARED_OPTIONS.coverOverlayOpacity,
    SHARED_OPTIONS.coverTextColor,
    SHARED_OPTIONS.coverStyle,
    SHARED_OPTIONS.showGuestName,
    SHARED_OPTIONS.imageMode,
  ],

  slug: 'minimal-mono',
  name: 'Minimal Mono',
  description: 'Tipografi besar, garis tipis, ruang lega. Tanpa ornamen, tanpa warna berlebih.',
  category: ['minimalis', 'modern'],
  tier: 'basic',
  badges: [],
  palette: ['#111111', '#fafaf9'],
  supports: [
    'cover',
    'hero',
    'quote',
    'couple',
    'countdown',
    'events',
    'location',
    'gallery',
    'closing',
  ],
  defaultTokens: baseTokens,
  previewImage: '/themes/minimal-mono/mockups/mono.webp',
  opening: 'fade',
  showBottomNav: false,

  family: 'minimal-editorial',
  colorways: [
    { id: 'mono', name: 'Mono', swatches: ['#111111', '#78716c', '#fafaf9'], tokens: baseTokens },
    { id: 'sage', name: 'Sage', swatches: ['#526b54', '#8a9a8b', '#f4f6f2'], tokens: sageTokens },
    { id: 'sand', name: 'Sand', swatches: ['#8a6a45', '#c4ad8c', '#faf6ef'], tokens: sandTokens },
    { id: 'navy', name: 'Navy', swatches: ['#1f2a44', '#8a94a6', '#f5f6fa'], tokens: navyTokens },
  ],
  layouts: {
    hero: ['hero-full', 'hero-split', 'hero-framed'],
    couple: ['couple-side', 'couple-stacked'],
    gallery: ['gallery-grid', 'gallery-masonry', 'gallery-carousel'],
  },
  tags: ['minimalis', 'editorial', 'monokrom', 'modern'],
  releasedAt: '2026-01-05',
  flexible: true,
  eventTypes: ['pernikahan', 'lainnya'],
  ornamentKind: 'hairline-none',
  motionSignature: 'line-draw',
  mockups: [
    { colorwayId: 'mono', images: ['/themes/minimal-mono/mockups/mono.webp'] },
    { colorwayId: 'sage', images: ['/themes/minimal-mono/mockups/sage.webp'] },
    { colorwayId: 'sand', images: ['/themes/minimal-mono/mockups/sand.webp'] },
  ],
};
