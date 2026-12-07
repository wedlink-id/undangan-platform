import type { ThemeManifest } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

export const manifest: ThemeManifest = {
  slug: 'rose-garden',
  name: 'Rose Garden',
  description: 'Pintu taman terbuka, mawar mekar saat scroll, kelopak beterbangan.',
  category: ['floral', 'modern'],
  tier: 'premium',
  badges: ['populer'],
  palette: ['#b8385b', '#d9a3b0', '#fffaf9'],
  supports: [
    'cover',
    'hero',
    'quote',
    'couple',
    'countdown',
    'events',
    'location',
    'story',
    'gallery',
    'dresscode',
    'closing',
  ],
  defaultTokens: {
    colors: {
      bg: '#fffaf9',
      surface: '#ffffff',
      primary: '#b8385b',
      accent: '#d9a3b0',
      text: '#3a2430',
      muted: '#8a6b75',
    },
    fonts: {
      display: FONT_STACKS.playfair,
      body: FONT_STACKS.inter,
      script: FONT_STACKS.greatVibes,
    },
    radius: '24px',
    motion: { intensity: 'high', ease: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  },
  previewImage: '/themes/rose-garden/thumbnail.webp',
  opening: 'door',
};
