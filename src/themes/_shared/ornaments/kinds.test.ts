import { describe, expect, it } from 'vitest';
import { THEME_MANIFESTS } from '@/themes/_core/registry';
import { ORNAMENTS } from '@/themes/_shared/ornaments';
import { isKnownOrnament, ornamentForKind } from '@/themes/_shared/ornaments/kinds';

describe('ornamen prosedural (Fase 9)', () => {
  it('setiap keluarga tema memetakan ke ornamen yang benar-benar ada', () => {
    for (const manifest of Object.values(THEME_MANIFESTS)) {
      if (!manifest.ornamentKind) continue;
      const name = ornamentForKind(manifest.ornamentKind);
      expect(name, `${manifest.slug}: ${manifest.ornamentKind}`).toBeTruthy();
      expect(isKnownOrnament(name as string)).toBe(true);
    }
  });

  it('pemetaan yang sudah ditetapkan tidak berubah diam-diam', () => {
    expect(ornamentForKind('floral-arch')).toBe('floral-spray');
    expect(ornamentForKind('paper-envelope')).toBe('paper-texture');
    expect(ornamentForKind('batik-parang')).toBe('batik-parang');
    expect(ornamentForKind('wood-grain')).toBe('wood-texture');
  });

  it('manifest tanpa ornamen / nilai asing tidak error', () => {
    expect(ornamentForKind(undefined)).toBeUndefined();
    expect(ornamentForKind('')).toBeUndefined();
    expect(ornamentForKind('ornamen-entah')).toBeUndefined();
  });

  it('semua ornamen yang dipetakan punya komponen', () => {
    for (const name of Object.keys(ORNAMENTS)) {
      expect(ORNAMENTS[name as keyof typeof ORNAMENTS]).toBeTypeOf('function');
    }
  });
});
