/**
 * Nama stack font per peran (tanpa dependensi next/font) supaya bisa dipakai
 * di manifest tema pada test/Node. Variabel `--font-*` diisi `fonts.ts` di
 * root layout.
 */
export const FONT_STACKS = {
  inter: 'var(--font-inter), system-ui, sans-serif',
  playfair: 'var(--font-playfair), Georgia, serif',
  cormorant: 'var(--font-cormorant), Georgia, serif',
  greatVibes: 'var(--font-great-vibes), cursive',
  pinyon: 'var(--font-pinyon), cursive',
  cinzel: 'var(--font-cinzel), Georgia, serif',
  amiri: 'var(--font-amiri), Georgia, serif',
} as const;

export type FontStackKey = keyof typeof FONT_STACKS;
