import { describe, expect, it } from 'vitest';
import {
  SHARED_OPTIONS,
  overlayRgba,
  parseOptionsParam,
  pickKnownOptions,
  resolveThemeOptions,
  toOptionsJson,
  type ThemeOptionDef,
} from '@/themes/_core/options';
import { THEME_MANIFESTS } from '@/themes/_core/registry';

const DEFS: ThemeOptionDef[] = [
  SHARED_OPTIONS.coverOverlay,
  SHARED_OPTIONS.coverOverlayOpacity,
  SHARED_OPTIONS.coverTextColor,
  SHARED_OPTIONS.coverStyle,
  SHARED_OPTIONS.showGuestName,
  SHARED_OPTIONS.imageMode,
];

describe('resolveThemeOptions', () => {
  it('tanpa pilihan mengembalikan default manifest', () => {
    const values = resolveThemeOptions(DEFS, undefined);
    expect(values.coverStyle).toBe('default');
    expect(values.showGuestName).toBe(true);
    expect(values.imageMode).toBe('foto');
    expect(values.coverOverlayOpacity).toBe(0);
  });

  it('membuang kunci asing (nilai tema lain tidak terbawa)', () => {
    const values = resolveThemeOptions(DEFS, { coverStyle: 'top', terserahTemaLain: 'x' });
    expect(values.coverStyle).toBe('top');
    expect(values).not.toHaveProperty('terserahTemaLain');
  });

  it('menjepit slider ke batas dan membulatkan', () => {
    expect(resolveThemeOptions(DEFS, { coverOverlayOpacity: 500 }).coverOverlayOpacity).toBe(80);
    expect(resolveThemeOptions(DEFS, { coverOverlayOpacity: -5 }).coverOverlayOpacity).toBe(0);
    expect(resolveThemeOptions(DEFS, { coverOverlayOpacity: 12.6 }).coverOverlayOpacity).toBe(13);
  });

  it('menolak warna bukan hex dan nilai choice di luar daftar', () => {
    const values = resolveThemeOptions(DEFS, { coverTextColor: 'merah', coverStyle: 'geometris' });
    expect(values.coverTextColor).toBe('#1c1917');
    expect(values.coverStyle).toBe('default');
  });

  it('menerima hex 3 dan 6 digit, menormalkan ke huruf kecil', () => {
    expect(resolveThemeOptions(DEFS, { coverOverlay: '#ABC' }).coverOverlay).toBe('#abc');
    expect(resolveThemeOptions(DEFS, { coverOverlay: '#AABBCC' }).coverOverlay).toBe('#aabbcc');
  });

  it('menolak tipe salah (toggle diberi string)', () => {
    expect(resolveThemeOptions(DEFS, { showGuestName: 'ya' }).showGuestName).toBe(true);
  });
});

describe('ganti tema tidak menghapus pilihan yang sama', () => {
  it('kunci yang sama dipertahankan, kunci khusus tema lain dibuang', () => {
    const themeA: ThemeOptionDef[] = [SHARED_OPTIONS.coverStyle, SHARED_OPTIONS.showGuestName];
    const themeB: ThemeOptionDef[] = [SHARED_OPTIONS.coverStyle, SHARED_OPTIONS.imageMode];
    const saved = { coverStyle: 'modern', showGuestName: false };

    const afterA = resolveThemeOptions(themeA, saved);
    const afterB = resolveThemeOptions(themeB, saved);

    expect(afterA.coverStyle).toBe('modern');
    expect(afterB.coverStyle).toBe('modern'); // dipertahankan
    expect(afterB).not.toHaveProperty('showGuestName'); // tidak didukung lagi
    expect(afterB.imageMode).toBe('foto');
  });
});

describe('pickKnownOptions', () => {
  it('hanya menyimpan kunci yang benar-benar dikirim dan dikenal', () => {
    const picked = pickKnownOptions(DEFS, { coverStyle: 'top', asing: 1 });
    expect(picked).toEqual({ coverStyle: 'top' });
  });

  it('objek kosong menghasilkan objek kosong', () => {
    expect(pickKnownOptions(DEFS, {})).toEqual({});
  });
});

describe('overlayRgba', () => {
  it('null saat opacity 0 (tidak ada lapisan)', () => {
    expect(overlayRgba({ coverOverlay: '#000000', coverOverlayOpacity: 0 })).toBeNull();
  });

  it('menambahkan alpha hex sesuai persentase', () => {
    expect(overlayRgba({ coverOverlay: '#000000', coverOverlayOpacity: 100 })).toBe('#000000ff');
    expect(overlayRgba({ coverOverlay: '#ffffff', coverOverlayOpacity: 50 })).toBe('#ffffff80');
  });

  it('null untuk warna tidak valid', () => {
    expect(overlayRgba({ coverOverlay: 'hitam', coverOverlayOpacity: 40 })).toBeNull();
  });
});

describe('toOptionsJson / parseOptionsParam', () => {
  it('bolak-balik lewat query string', () => {
    const values = { coverStyle: 'top', showGuestName: false, coverOverlayOpacity: 25 };
    expect(
      parseOptionsParam(decodeURIComponent(encodeURIComponent(toOptionsJson(values)))),
    ).toEqual(values);
  });

  it('JSON rusak menjadi objek kosong, bukan error', () => {
    expect(parseOptionsParam('{bukan json')).toEqual({});
    expect(parseOptionsParam('[1,2]')).toEqual({});
    expect(parseOptionsParam(null)).toEqual({});
  });
});

describe('manifest tema', () => {
  it('empat keluarga prioritas mendeklarasikan keenam opsi', () => {
    for (const slug of ['minimal-mono', 'rose-garden', 'vintage-letter', 'javanese-batik']) {
      const manifest = THEME_MANIFESTS[slug];
      expect(manifest?.options, slug).toHaveLength(6);
      const keys = (manifest?.options ?? []).map((def) => def.key).sort();
      expect(keys, slug).toEqual(
        [
          'coverOverlay',
          'coverOverlayOpacity',
          'coverStyle',
          'coverTextColor',
          'imageMode',
          'showGuestName',
        ].sort(),
      );
    }
  });
});
