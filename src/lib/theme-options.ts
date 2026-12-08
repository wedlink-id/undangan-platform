import { FONT_STACKS, type FontStackKey } from '@/themes/_core/font-stacks';

export type FontRole = 'display' | 'body' | 'script';
export type FontOption = {
  key: FontStackKey;
  label: string;
  stack: string;
  roles: FontRole[];
  note: string;
};

/**
 * Pilihan font editor Tampilan (docs/03 §3). Nilai yang disimpan adalah stack
 * CSS persis seperti token tema, sehingga tema & override memakai format sama.
 */
export const FONT_OPTIONS: FontOption[] = [
  {
    key: 'playfair',
    label: 'Playfair Display',
    stack: FONT_STACKS.playfair,
    roles: ['display', 'script'],
    note: 'Serif klasik, judul elegan',
  },
  {
    key: 'cormorant',
    label: 'Cormorant Garamond',
    stack: FONT_STACKS.cormorant,
    roles: ['display'],
    note: 'Serif tipis, mewah',
  },
  {
    key: 'greatVibes',
    label: 'Great Vibes',
    stack: FONT_STACKS.greatVibes,
    roles: ['script'],
    note: 'Script kaligrafi untuk nama',
  },
  {
    key: 'pinyon',
    label: 'Pinyon Script',
    stack: FONT_STACKS.pinyon,
    roles: ['script'],
    note: 'Script ramping, vintage',
  },
  {
    key: 'inter',
    label: 'Inter',
    stack: FONT_STACKS.inter,
    roles: ['body'],
    note: 'Sans netral, mudah dibaca',
  },
  {
    key: 'cinzel',
    label: 'Cinzel',
    stack: FONT_STACKS.cinzel,
    roles: ['display'],
    note: 'Kapital Romawi, berwibawa',
  },
  {
    key: 'amiri',
    label: 'Amiri',
    stack: FONT_STACKS.amiri,
    roles: ['body', 'display'],
    note: 'Serif Naskh, ayat Arab (RTL)',
  },
];

export function fontOptionsForRole(role: FontRole): FontOption[] {
  return FONT_OPTIONS.filter((option) => option.roles.includes(role));
}

export function findFontByStack(stack: string | undefined): FontOption | null {
  if (!stack) return null;
  return FONT_OPTIONS.find((option) => option.stack === stack) ?? null;
}

export function isAllowedFontStack(stack: string): boolean {
  return FONT_OPTIONS.some((option) => option.stack === stack);
}
