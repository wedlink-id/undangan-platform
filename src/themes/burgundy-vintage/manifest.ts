import type { ThemeManifest } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

export const manifest: ThemeManifest = {
  slug: 'burgundy-vintage',
  name: 'Burgundy Vintage',
  description: 'Amplop marun, segel lilin emas, surat tua dan foto bernuansa sepia.',
  category: ['vintage', 'luxury'],
  tier: 'luxury',
  badges: ['baru'],
  palette: ['#5b1b25', '#c9a24b', '#f6efe4'],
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
      bg: '#f6efe4',
      surface: '#fffdf7',
      primary: '#5b1b25',
      accent: '#c9a24b',
      text: '#3b2a22',
      muted: '#7c6353',
    },
    fonts: {
      display: FONT_STACKS.cormorant,
      body: FONT_STACKS.inter,
      script: FONT_STACKS.pinyon,
    },
    radius: '4px',
    motion: { intensity: 'medium', ease: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  },
  previewImage: '/themes/burgundy-vintage/thumbnail.webp',
  opening: 'envelope',
};
