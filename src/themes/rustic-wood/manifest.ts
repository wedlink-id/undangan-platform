import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

/**
 * rustic-wood — keluarga rustic-cabin (docs/19).
 * Papan kayu, lampu string, dan foto tergantung di tali.
 */

const naturalTokens: ThemeTokens = {
  colors: {
    bg: '#f6efe3',
    surface: '#fffdf7',
    primary: '#5a3a1e',
    accent: '#4a6b3a',
    text: '#3a2c1d',
    muted: '#695847',
  },
  fonts: {
    display: FONT_STACKS.playfair,
    body: FONT_STACKS.inter,
    script: FONT_STACKS.pinyon,
  },
  radius: '3px',
  motion: { intensity: 'medium', ease: 'cubic-bezier(0.4, 0, 0.2, 1)' },
};

const whiteWashTokens: ThemeTokens = {
  ...naturalTokens,
  colors: {
    bg: '#fbfaf7',
    surface: '#ffffff',
    primary: '#3f4a36',
    accent: '#7a8a6a',
    text: '#33372e',
    muted: '#5d6154',
  },
};

export const manifest: ThemeManifest = {
  slug: 'rustic-wood',
  name: 'Rustic Wood',
  description: 'Papan kayu, lampu string, dan foto tergantung di tali.',
  category: ['rustic', 'vintage'],
  tier: 'eksklusif',
  badges: ['baru'],
  palette: ['#5a3a1e', '#4a6b3a', '#f6efe3'],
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
  defaultTokens: naturalTokens,
  previewImage: '/themes/rustic-wood/mockups/natural.webp',
  opening: 'scroll',

  family: 'rustic-cabin',
  colorways: [
    {
      id: 'natural',
      name: 'Natural',
      swatches: ['#8a5a33', '#4a6b3a', '#f6efe3'],
      tokens: naturalTokens,
    },
    {
      id: 'white-wash',
      name: 'White-wash',
      swatches: ['#3f4a36', '#7a8a6a', '#fbfaf7'],
      tokens: whiteWashTokens,
    },
  ],
  layouts: {
    hero: ['hero-framed', 'hero-arch'],
    couple: ['couple-carousel', 'couple-stacked'],
    events: ['events-cards', 'events-timeline'],
    gallery: ['gallery-masonry', 'gallery-filmstrip'],
  },
  tags: ['kayu', 'rustic', 'lampu', 'alam', 'hangat'],
  releasedAt: '2026-03-14',
  flexible: true,
  eventTypes: ['pernikahan', 'lainnya'],
  ornamentKind: 'kraft-wood',
  motionSignature: 'string-flicker',
  mockups: [
    { colorwayId: 'natural', images: ['/themes/rustic-wood/mockups/natural.webp'] },
    { colorwayId: 'white-wash', images: ['/themes/rustic-wood/mockups/white-wash.webp'] },
  ],
};
