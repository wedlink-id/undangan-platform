import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

/**
 * dark-moody — "Sinematik Gelap" (docs/19 §8).
 * Sorot cahaya melebar, film grain, judul kapital raksasa, strip film.
 * Keluarga `cinematic-noir`: Playfair (judul) + Inter ringan (isi).
 */

const noir: ThemeTokens = {
  colors: {
    bg: '#0b0b0c',
    surface: '#141416',
    primary: '#c8b27a',
    accent: '#e6d7ab',
    text: '#f2efe9',
    muted: '#a9a49b',
  },
  fonts: {
    display: FONT_STACKS.playfair,
    body: FONT_STACKS.inter,
    script: FONT_STACKS.playfair,
  },
  radius: '2px',
  motion: { intensity: 'medium', ease: 'cubic-bezier(0.4, 0, 0.2, 1)' },
};

const forestDark: ThemeTokens = {
  ...noir,
  colors: {
    bg: '#0f1a14',
    surface: '#16241c',
    primary: '#bfd8c2',
    accent: '#e3efe4',
    text: '#e9efe9',
    muted: '#a0ada2',
  },
};

const wine: ThemeTokens = {
  ...noir,
  colors: {
    bg: '#1b0d12',
    surface: '#25131a',
    primary: '#e0b9c2',
    accent: '#f6e3e7',
    text: '#f3e8ea',
    muted: '#b8a3a8',
  },
};

export const manifest: ThemeManifest = {
  slug: 'dark-moody',
  name: 'Dark Moody',
  description: 'Sinematik gelap: sorot melebar, film grain, judul kapital raksasa.',
  category: ['luxury'],
  tier: 'premium',
  badges: ['baru'],
  palette: [noir.colors.primary, noir.colors.bg],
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
  defaultTokens: noir,
  previewImage: '/themes/dark-moody/mockups/noir.webp',
  opening: 'fade',

  family: 'cinematic-noir',
  colorways: [
    { id: 'noir', name: 'Noir', swatches: ['#c8b27a', '#0b0b0c', '#f2efe9'], tokens: noir },
    {
      id: 'forest-dark',
      name: 'Forest Dark',
      swatches: ['#bfd8c2', '#0f1a14', '#e9efe9'],
      tokens: forestDark,
    },
    { id: 'wine', name: 'Wine', swatches: ['#e0b9c2', '#1b0d12', '#f3e8ea'], tokens: wine },
  ],
  layouts: {
    hero: ['hero-full', 'hero-split'],
    couple: ['couple-carousel', 'couple-side'],
    events: ['events-numbered', 'events-timeline'],
    gallery: ['gallery-filmstrip', 'gallery-grid'],
  },
  tags: ['gelap', 'sinematik', 'film', 'kontras', 'modern'],
  releasedAt: '2026-03-10',
  flexible: true,
  eventTypes: ['pernikahan', 'lainnya'],
  ornamentKind: 'film-strip',
  motionSignature: 'spotlight-reveal',
  mockups: [
    { colorwayId: 'noir', images: ['/themes/dark-moody/mockups/noir.webp'] },
    { colorwayId: 'forest-dark', images: ['/themes/dark-moody/mockups/forest-dark.webp'] },
    { colorwayId: 'wine', images: ['/themes/dark-moody/mockups/wine.webp'] },
  ],
};
