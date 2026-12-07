import type { ThemeManifest } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

export const manifest: ThemeManifest = {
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
  defaultTokens: {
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
  },
  previewImage: '/themes/minimal-mono/thumbnail.webp',
  opening: 'fade',
  showBottomNav: false,
};
