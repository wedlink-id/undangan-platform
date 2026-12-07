import type { CSSProperties } from 'react';
import type { InvitationDesign } from '@/types/dto';
import type { ThemeTokens } from '@/themes/_core/contract';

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
