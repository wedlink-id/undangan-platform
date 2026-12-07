/**
 * Utilitas kontras WCAG 2.1 (docs/03 §4: kontras teks ≥ 4.5:1).
 * Dipakai editor warna untuk memberi peringatan otomatis.
 */

export type Rgb = { r: number; g: number; b: number };

export function parseHex(hex: string): Rgb | null {
  const value = hex.trim().replace(/^#/, '');
  if (value.length === 3) {
    const [r, g, b] = value.split('');
    if (!r || !g || !b) return null;
    return parseHex(`#${r}${r}${g}${g}${b}${b}`);
  }
  if (value.length !== 6) return null;
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return null;
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  };
}

function channel(value: number): number {
  const srgb = value / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(color: Rgb): number {
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

/** Rasio kontras 1–21, dibulatkan 2 desimal. `null` bila warna tidak valid. */
export function contrastRatio(foreground: string, background: string): number | null {
  const fg = parseHex(foreground);
  const bg = parseHex(background);
  if (!fg || !bg) return null;
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export type ContrastLevel = 'fail' | 'large' | 'pass';

export function contrastLevel(ratio: number | null): ContrastLevel {
  if (ratio === null) return 'fail';
  if (ratio >= 4.5) return 'pass';
  if (ratio >= 3) return 'large';
  return 'fail';
}

export interface ContrastCheck {
  pair: string;
  fg: string;
  bg: string;
  ratio: number | null;
  level: ContrastLevel;
  message: string;
}

/** Pasangan warna penting yang diperiksa otomatis di editor. */
export function checkPalette(colors: {
  text: string;
  bg: string;
  primary: string;
  muted: string;
  surface: string;
}): ContrastCheck[] {
  const pairs: Array<{ pair: string; fg: string; bg: string }> = [
    { pair: 'Teks utama / latar', fg: colors.text, bg: colors.bg },
    { pair: 'Teks redup / latar', fg: colors.muted, bg: colors.bg },
    { pair: 'Aksen utama / latar', fg: colors.primary, bg: colors.bg },
    { pair: 'Teks / permukaan', fg: colors.text, bg: colors.surface },
    { pair: 'Teks / aksen utama', fg: colors.bg, bg: colors.primary },
  ];

  return pairs.map(({ pair, fg, bg }) => {
    const ratio = contrastRatio(fg, bg);
    const level = contrastLevel(ratio);
    const message =
      level === 'pass'
        ? 'Aman (AA)'
        : level === 'large'
          ? 'Hanya untuk teks besar (≥24px / 18px bold)'
          : 'Terlalu rendah — sulit dibaca';
    return { pair, fg, bg, ratio, level, message };
  });
}
