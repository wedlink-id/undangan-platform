import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BLOCKED_WORDS,
  findBlockedWord,
  maskBlockedWords,
  normalizeText,
} from '@/lib/moderation/filter';
import { GALLERY_QUOTA_PREVIEW, galleryQuotaForPlan } from '@/lib/plans/quota';
import { dictionaryKeys, getTranslator, TRANSLATION_KEYS } from '@/lib/i18n';

describe('filter kata terlarang', () => {
  it('menormalkan huruf besar, aksen, dan leet', () => {
    expect(normalizeText('  GÖBL0K  ')).toBe('goblok');
    expect(normalizeText('B4J1NG4N!')).toBe('bajingan');
  });

  it('mendeteksi kata terlarang dengan batas kata', () => {
    expect(findBlockedWord('Dasar goblok kamu', DEFAULT_BLOCKED_WORDS)).toBe('goblok');
    expect(findBlockedWord('ANJING sekali', DEFAULT_BLOCKED_WORDS)).toBe('anjing');
  });

  it('tidak salah menandai kata yang mengandung potongan kata', () => {
    expect(findBlockedWord('Tolong bantu tais itu', DEFAULT_BLOCKED_WORDS)).toBeNull();
    expect(findBlockedWord('Kami bahagia sekali', DEFAULT_BLOCKED_WORDS)).toBeNull();
  });

  it('menghormati daftar kata kustom', () => {
    expect(findBlockedWord('promo judi online', ['judi'])).toBe('judi');
    expect(findBlockedWord('promo judi online', [])).toBeNull();
  });

  it('menyamarkan kata terlarang bila perlu', () => {
    expect(maskBlockedWords('dasar goblok', ['goblok'])).toBe('dasar ******');
  });
});

describe('kuota galeri untuk tampilan', () => {
  it('sesuai docs (2/10/20/20)', () => {
    expect(GALLERY_QUOTA_PREVIEW).toEqual({ basic: 2, premium: 10, eksklusif: 20, luxury: 20 });
    expect(galleryQuotaForPlan('premium')).toBe(10);
  });
});

describe('i18n', () => {
  it('kamus ID dan EN punya kunci yang sama', () => {
    expect(dictionaryKeys('en')).toEqual(dictionaryKeys('id'));
    expect(TRANSLATION_KEYS.length).toBeGreaterThan(50);
  });

  it('menerjemahkan label umum', () => {
    expect(getTranslator('id')('cover.open')).toBe('Buka Undangan');
    expect(getTranslator('en')('cover.open')).toBe('Open Invitation');
  });

  it('mengisi variabel interpolasi', () => {
    expect(getTranslator('id')('rsvp.paxLabel', { max: 4 })).toContain('maks 4');
    expect(getTranslator('en')('gallery.quotaHint', { count: 3, limit: 10 })).toBe(
      '3 of 10 photos (plan quota)',
    );
  });

  it('fallback ke kunci bila tidak ada (tidak pernah crash)', () => {
    expect(getTranslator('en')('nav.menu')).toBe('Invitation navigation');
  });
});
