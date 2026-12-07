import { describe, expect, it } from 'vitest';
import { buildStorageKey, validateUpload, UPLOAD_LIMITS } from '@/lib/upload/validate';
import {
  completeSectionOrder,
  moveSection,
  toggleVisibility,
  isVisible,
} from '@/lib/sections/editor';
import { SECTION_KEYS } from '@/types/section-data';

const MB = 1024 * 1024;

describe('validasi upload', () => {
  it('menerima JPG/PNG/WebP dalam batas ukuran', () => {
    for (const mime of ['image/jpeg', 'image/png', 'image/webp']) {
      expect(validateUpload({ kind: 'gallery', mime, size: 1 * MB, filename: 'a.jpg' }).ok).toBe(
        true,
      );
    }
    expect(
      validateUpload({ kind: 'gallery', mime: 'image/jpeg', size: UPLOAD_LIMITS.image + 1 }).ok,
    ).toBe(false);
  });

  it('menolak format berbahaya walau mime dipalsukan', () => {
    for (const name of ['x.svg', 'x.svgz', 'x.gif', 'x.html', 'x.php', 'x.js']) {
      expect(
        validateUpload({ kind: 'gallery', mime: 'image/png', size: 1000, filename: name }).ok,
      ).toBe(false);
    }
    expect(
      validateUpload({ kind: 'cover', mime: 'text/html', size: 1000, filename: 'a.png' }).ok,
    ).toBe(false);
  });

  it('musik wajib MP3 ≤ 3 MB', () => {
    expect(
      validateUpload({ kind: 'music', mime: 'audio/mpeg', size: 2 * MB, filename: 'lagu.mp3' }).ok,
    ).toBe(true);
    expect(
      validateUpload({ kind: 'music', mime: 'audio/mpeg', size: 3 * MB + 1, filename: 'lagu.mp3' })
        .ok,
    ).toBe(false);
    expect(
      validateUpload({ kind: 'music', mime: 'audio/mpeg', size: 2 * MB, filename: 'lagu.wav' }).ok,
    ).toBe(false);
    expect(
      validateUpload({ kind: 'music', mime: 'audio/wav', size: 2 * MB, filename: 'lagu.mp3' }).ok,
    ).toBe(false);
  });

  it('menolak berkas kosong', () => {
    expect(
      validateUpload({ kind: 'gallery', mime: 'image/png', size: 0, filename: 'a.png' }).ok,
    ).toBe(false);
  });

  it('key storage memakai UUID, bukan nama file pengguna', () => {
    const key = buildStorageKey(
      '55555555-5555-4555-8555-555555555555',
      'gallery',
      'abc-123',
      'webp',
    );
    expect(key).toBe('55555555-5555-4555-8555-555555555555/gallery/abc-123.webp');
    expect(key).not.toContain('..');
  });
});

describe('urutan section', () => {
  it('melengkapi section yang belum ada di urutan', () => {
    const order = completeSectionOrder(['closing', 'cover']);
    expect(order[0]).toBe('closing');
    expect(order).toHaveLength(SECTION_KEYS.length);
    expect(new Set(order).size).toBe(SECTION_KEYS.length);
  });

  it('memindahkan section dan menolak key asing', () => {
    const base = ['cover', 'hero', 'quote'];
    expect(moveSection(base, 'cover', 'quote').slice(0, 3)).toEqual(['hero', 'quote', 'cover']);
    expect(moveSection(base, 'tidak-ada', 'quote')).toEqual(completeSectionOrder(base));
  });

  it('toggle visibilitas default tampil', () => {
    expect(isVisible({}, 'hero')).toBe(true);
    const hidden = toggleVisibility({}, 'hero');
    expect(hidden.hero).toBe(false);
    expect(isVisible(hidden, 'hero')).toBe(false);
    expect(toggleVisibility(hidden, 'hero').hero).toBe(true);
  });
});
