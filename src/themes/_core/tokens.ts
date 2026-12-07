import type { CSSProperties } from 'react';
import type { InvitationDesign } from '@/types/dto';
import type { ThemeColorway, ThemeTokens } from '@/themes/_core/contract';

/**
 * Terapkan varian warna (colorway) dari manifest ke token dasar.
 * Colorway memperkenalkan token penuh (warna + font + radius + motion), lalu
 * override manual pemilik (`design`) tetap menang — lihat `resolveThemeTokens`.
 */
export function applyColorway(
  base: ThemeTokens,
  colorways: ThemeColorway[] | undefined,
  colorwayId: string | undefined,
): ThemeTokens {
  if (!colorways || colorways.length === 0) return base;
  const chosen = colorwayId ? colorways.find((item) => item.id === colorwayId) : undefined;
  const colorway = chosen ?? colorways[0];
  if (!colorway) return base;
  return {
    ...base,
    ...colorway.tokens,
    colors: { ...base.colors, ...colorway.tokens.colors },
    fonts: { ...base.fonts, ...colorway.tokens.fonts },
    motion: { ...base.motion, ...colorway.tokens.motion },
  };
}

/** Warna titik pilihan varian (fallback: token varian). */
export function colorwaySwatches(colorway: ThemeColorway): string[] {
  if (colorway.swatches.length > 0) return colorway.swatches;
  return [colorway.tokens.colors.primary, colorway.tokens.colors.bg];
}

/**
 * Gabungkan token default tema dengan override dari `invitation.design`
 * (menu Tampilan di dashboard). Hanya warna & font yang boleh ditimpa.
 */
export function resolveThemeTokens(
  base: ThemeTokens,
  design?: InvitationDesign | null,
): ThemeTokens {
  if (!design) return base;

  const colors = { ...base.colors };
  for (const [key, value] of Object.entries(design.colors ?? {})) {
    if (!value) continue;
    if (key in colors) {
      colors[key as keyof ThemeTokens['colors']] = value;
    }
  }

  const fonts = { ...base.fonts };
  for (const [key, value] of Object.entries(design.fonts ?? {})) {
    if (!value) continue;
    if (key === 'display' || key === 'body' || key === 'script') {
      fonts[key] = value;
    }
  }

  const motion = design.motion ? { ...base.motion, intensity: design.motion } : base.motion;

  return { ...base, colors, fonts, motion };
}

export type ThemeCssVars = CSSProperties & Record<`--${string}`, string>;

/** Token → CSS variables (docs/03 §2) untuk root elemen undangan. */
export function themeTokensToCssVars(tokens: ThemeTokens): ThemeCssVars {
  return {
    '--c-bg': tokens.colors.bg,
    '--c-surface': tokens.colors.surface,
    '--c-primary': tokens.colors.primary,
    '--c-accent': tokens.colors.accent,
    '--c-text': tokens.colors.text,
    '--c-muted': tokens.colors.muted,
    '--f-display': tokens.fonts.display,
    '--f-body': tokens.fonts.body,
    '--f-script': tokens.fonts.script ?? tokens.fonts.display,
    '--radius': tokens.radius,
    '--ease': tokens.motion.ease,
  };
}
