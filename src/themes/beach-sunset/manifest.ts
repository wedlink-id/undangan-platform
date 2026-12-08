import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

/**
 * beach-sunset — keluarga coastal-dusk (docs/19).
 * Senja pantai: gradasi langit, ombak berlapis, pasir hangat.
 */

const sunsetTokens: ThemeTokens = {
  colors: {
    bg: '#fff7f0',
    surface: '#fffdfa',
    primary: '#a63a1e',
    accent: '#e8743f',
    text: '#40261c',
    muted: '#6d5445',
  },
  fonts: {
    display: FONT_STACKS.cormorant,
    body: FONT_STACKS.inter,
    script: FONT_STACKS.greatVibes,
  },
  radius: '8px',
  motion: { intensity: 'medium', ease: 'cubic-bezier(0.25, 1, 0.5, 1)' },
};

const aquaTokens: ThemeTokens = {
  ...sunsetTokens,
  colors: {
    bg: '#f4fdfd',
    surface: '#ffffff',
    primary: '#17606b',
    accent: '#57b3bb',
    text: '#123a40',
    muted: '#4c6969',
  },
};

export const manifest: ThemeManifest = {
  slug: 'beach-sunset',
  name: 'Beach Sunset',
  description: 'Senja pantai: gradasi langit, ombak berlapis, pasir hangat.',
  category: ['modern', 'floral'],
  tier: 'premium',
  badges: ['baru'],
  palette: ['#a63a1e', '#e8743f', '#fff7f0'],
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
    'rsvp',
    'gift',
    'closing',
  ],
  defaultTokens: sunsetTokens,
  previewImage: '/themes/beach-sunset/mockups/sunset.webp',
  opening: 'fade',

  family: 'coastal-dusk',
  colorways: [
    {
      id: 'sunset',
      name: 'Sunset',
      swatches: ['#a63a1e', '#e8743f', '#fff7f0'],
      tokens: sunsetTokens,
    },
    { id: 'aqua', name: 'Aqua', swatches: ['#17606b', '#57b3bb', '#f4fdfd'], tokens: aquaTokens },
  ],
  layouts: {
    hero: ['hero-split', 'hero-full'],
    couple: ['couple-side', 'couple-stacked'],
    events: ['events-numbered', 'events-timeline'],
    gallery: ['gallery-filmstrip', 'gallery-grid'],
  },
  tags: ['pantai', 'senja', 'ombak', 'hangat', 'santai'],
  releasedAt: '2026-03-13',
  flexible: true,
  eventTypes: ['pernikahan', 'lainnya'],
  ornamentKind: 'ocean-wave',
  motionSignature: 'wave-roll',
  mockups: [
    { colorwayId: 'sunset', images: ['/themes/beach-sunset/mockups/sunset.webp'] },
    { colorwayId: 'aqua', images: ['/themes/beach-sunset/mockups/aqua.webp'] },
  ],
};
