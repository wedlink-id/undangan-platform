import {
  Cormorant_Garamond,
  Great_Vibes,
  Inter,
  Pinyon_Script,
  Playfair_Display,
} from 'next/font/google';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

/**
 * Font self-host lewat next/font (docs/03 §3: maks 3 font per tema, preload
 * hanya yang dipakai cover). Semua variabel dipasang di <html> oleh root layout;
 * token tema memakai `var(--font-*)` sehingga tema bisa berganti tanpa memuat
 * font baru.
 */
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});
const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '600'],
  variable: '--font-cormorant',
  display: 'swap',
  preload: false,
});
const greatVibes = Great_Vibes({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-great-vibes',
  display: 'swap',
  preload: false,
});
const pinyon = Pinyon_Script({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-pinyon',
  display: 'swap',
  preload: false,
});

export const FONT_CLASS_NAMES = [
  inter.variable,
  playfair.variable,
  cormorant.variable,
  greatVibes.variable,
  pinyon.variable,
].join(' ');

export { FONT_STACKS };
