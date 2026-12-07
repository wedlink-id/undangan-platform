import { describe, expect, it } from 'vitest';
import { resolveThemeTokens, themeTokensToCssVars } from '@/themes/_core/tokens';
import {
  pickMotionLevel,
  downgradeIntensity,
  allowsParticles,
  allowsParallax,
} from '@/themes/_core/motion/useMotionLevel';
import { manifest as minimalMono } from '@/themes/minimal-mono/manifest';

const base = minimalMono.defaultTokens;

describe('resolveThemeTokens', () => {
  it('memakai token tema bila tidak ada override', () => {
    expect(resolveThemeTokens(base, null)).toBe(base);
  });

  it('menimpa warna & font dari menu Tampilan, sisanya tetap', () => {
    const resolved = resolveThemeTokens(base, {
      colors: { primary: '#ff0066', accent: '#00ff88' },
      fonts: { script: 'var(--font-great-vibes)' },
    });

    expect(resolved.colors.primary).toBe('#ff0066');
    expect(resolved.colors.accent).toBe('#00ff88');
    expect(resolved.colors.bg).toBe(base.colors.bg);
    expect(resolved.fonts.script).toBe('var(--font-great-vibes)');
    expect(resolved.fonts.display).toBe(base.fonts.display);
    expect(resolved.motion).toEqual(base.motion);
  });

  it('mengabaikan key warna yang tidak dikenal', () => {
    const resolved = resolveThemeTokens(base, {
      colors: { primary: '#123456' },
    });
    expect(Object.keys(resolved.colors).sort()).toEqual(
      ['accent', 'bg', 'muted', 'primary', 'surface', 'text'].sort(),
    );
  });
});

describe('themeTokensToCssVars', () => {
  it('memetakan token ke CSS variables docs/03', () => {
    const vars = themeTokensToCssVars(base);
    expect(vars['--c-primary']).toBe(base.colors.primary);
    expect(vars['--f-display']).toBe(base.fonts.display);
    expect(vars['--radius']).toBe(base.radius);
    expect(vars['--ease']).toBe(base.motion.ease);
  });

  it('script jatuh ke display bila tema tidak punya font script', () => {
    const vars = themeTokensToCssVars({ ...base, fonts: { display: 'X', body: 'Y' } });
    expect(vars['--f-script']).toBe('X');
  });
});

describe('intensitas animasi (docs/06 §4)', () => {
  it('prefers-reduced-motion selalu low', () => {
    expect(pickMotionLevel('high', { reducedMotion: true })).toBe('low');
  });

  it('perangkat lemah turun satu tingkat', () => {
    expect(pickMotionLevel('high', { reducedMotion: false, cores: 4 })).toBe('medium');
    expect(pickMotionLevel('high', { reducedMotion: false, memoryGb: 2 })).toBe('medium');
    expect(pickMotionLevel('medium', { reducedMotion: false, cores: 2 })).toBe('low');
  });

  it('perangkat normal memakai intensitas tema', () => {
    expect(pickMotionLevel('medium', { reducedMotion: false, cores: 8, memoryGb: 8 })).toBe(
      'medium',
    );
  });

  it('downgrade tidak turun di bawah low', () => {
    expect(downgradeIntensity('low')).toBe('low');
    expect(downgradeIntensity('high', 5)).toBe('low');
  });

  it('parallax hanya medium/high, partikel hanya high', () => {
    expect(allowsParallax('low')).toBe(false);
    expect(allowsParallax('medium')).toBe(true);
    expect(allowsParticles('medium')).toBe(false);
    expect(allowsParticles('high')).toBe(true);
  });
});
