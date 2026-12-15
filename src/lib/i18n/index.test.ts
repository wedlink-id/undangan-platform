import { describe, expect, it } from 'vitest';
import { SUPPORTED_LANGS, dictionaryKeys, getTranslator } from '@/lib/i18n';

describe('kamus i18n', () => {
  it('semua bahasa punya kunci yang sama persis', () => {
    const [primary, ...rest] = SUPPORTED_LANGS;
    const expected = dictionaryKeys(primary!);
    expect(expected.length).toBeGreaterThan(100);
    for (const lang of rest) {
      expect(dictionaryKeys(lang)).toEqual(expected);
    }
  });

  it('tidak ada teks kosong', () => {
    for (const lang of SUPPORTED_LANGS) {
      const t = getTranslator(lang);
      for (const key of dictionaryKeys(lang)) {
        expect(t(key as never).trim().length, `${lang}:${key}`).toBeGreaterThan(0);
      }
    }
  });

  it('mengisi variabel pada kunci tur/undo/versi', () => {
    const id = getTranslator('id');
    expect(id('dash.tour.label', { current: 2, total: 6 })).toContain('2');
    expect(id('dash.tour.label', { current: 2, total: 6 })).toContain('6');
    expect(id('dash.undo.undo', { count: 3 })).toContain('3');
    expect(id('dash.versions.limit', { count: 20 })).toContain('20');

    const en = getTranslator('en');
    expect(en('dash.tour.next')).toBe('Next');
    expect(en('dash.assistant.mute')).not.toBe(id('dash.assistant.mute'));
  });

  it('kunci tak dikenal dikembalikan apa adanya (tidak crash)', () => {
    expect(getTranslator('id')('tidak.ada.kunci' as never)).toBe('tidak.ada.kunci');
  });
});
