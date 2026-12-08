import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

/**
 * korean-polaroid — keluarga korean-studio (docs/19).
 * Studio bersih, polaroid berjatuhan, caption tulisan tangan.
 */

const greyTokens: ThemeTokens = {
  colors: {
    bg: '#e9e9eb',
    surface: '#ffffff',
    primary: '#2b2b2e',
    accent: '#6b6b70',
    text: '#232326',
    muted: '#5c5c61',
  },
  fonts: {
    display: FONT_STACKS.inter,
    body: FONT_STACKS.inter,
    script: FONT_STACKS.greatVibes,
  },
  radius: '14px',
  motion: { intensity: 'medium', ease: 'cubic-bezier(0.22, 1, 0.36, 1)' },
};

const pinkTokens: ThemeTokens = {
  ...greyTokens,
  colors: {
    bg: '#f6d6dc',
    surface: '#fffafb',
    primary: '#3a2a2e',
    accent: '#8c3f52',
    text: '#2f2427',
    muted: '#6a4a52',
  },
};

const creamTokens: ThemeTokens = {
  ...greyTokens,
  colors: {
    bg: '#f6f0e6',
    surface: '#fffdf8',
    primary: '#34302a',
    accent: '#7a6a52',
    text: '#2b2823',
    muted: '#665e52',
  },
};

export const manifest: ThemeManifest = {
  slug: 'korean-polaroid',
  name: 'Korean Polaroid',
  description: 'Studio bersih, polaroid berjatuhan, caption tulisan tangan.',
  category: ['minimalis', 'modern'],
  tier: 'premium',
  badges: ['baru'],
  palette: ['#2b2b2e', '#6b6b70', '#e9e9eb'],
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
  defaultTokens: greyTokens,
  previewImage: '/themes/korean-polaroid/mockups/grey.webp',
  opening: 'scroll',

  family: 'korean-studio',
  colorways: [
    { id: 'grey', name: 'Grey', swatches: ['#2b2b2e', '#6b6b70', '#e9e9eb'], tokens: greyTokens },
    { id: 'pink', name: 'Pink', swatches: ['#3a2a2e', '#8c3f52', '#f6d6dc'], tokens: pinkTokens },
    {
      id: 'cream',
      name: 'Cream',
      swatches: ['#34302a', '#7a6a52', '#f6f0e6'],
      tokens: creamTokens,
    },
  ],
  layouts: {
    hero: ['hero-split', 'hero-framed'],
    couple: ['couple-carousel', 'couple-side'],
    events: ['events-cards', 'events-numbered'],
    gallery: ['gallery-carousel', 'gallery-grid'],
  },
  tags: ['korea', 'polaroid', 'studio', 'bersih', 'pastel'],
  releasedAt: '2026-03-11',
  flexible: true,
  eventTypes: ['pernikahan', 'lainnya'],
  ornamentKind: 'polaroid-stack',
  motionSignature: 'polaroid-breathe',
  mockups: [
    { colorwayId: 'grey', images: ['/themes/korean-polaroid/mockups/grey.webp'] },
    { colorwayId: 'pink', images: ['/themes/korean-polaroid/mockups/pink.webp'] },
    { colorwayId: 'cream', images: ['/themes/korean-polaroid/mockups/cream.webp'] },
  ],
};
