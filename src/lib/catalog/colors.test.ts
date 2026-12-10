import { describe, expect, it } from 'vitest';
import { COLOR_CHIPS, COLOR_IDS, colorFamilies, colorFamily, parseHex } from '@/lib/catalog/colors';

describe('parseHex', () => {
  it('menerima #rgb, #rrggbb, dan #rrggbbaa', () => {
    expect(parseHex('#fff')).toEqual([255, 255, 255]);
    expect(parseHex('8c2f39')).toEqual([140, 47, 57]);
    expect(parseHex('#8c2f39ff')).toEqual([140, 47, 57]);
  });

  it('menolak nilai yang bukan hex', () => {
    expect(parseHex('maroon')).toBeNull();
    expect(parseHex('#12345')).toBeNull();
    expect(parseHex('')).toBeNull();
  });
});

describe('colorFamily', () => {
  it('memetakan hue dasar ke keluarga yang benar', () => {
    expect(colorFamily('#8c2f39')).toBe('merah');
    expect(colorFamily('#c2410c')).toBe('oranye');
    expect(colorFamily('#3f6212')).toBe('hijau');
    expect(colorFamily('#1e3a5f')).toBe('biru');
    expect(colorFamily('#6d28d9')).toBe('ungu');
    expect(colorFamily('#c8a24a')).toBe('kuning');
  });

  it('merah dan maroon satu keluarga, rose terpisah sebagai pink', () => {
    expect(colorFamily('#8c2f39')).toBe('merah');
    expect(colorFamily('#e11d48')).toBe('merah');
    expect(colorFamily('#f472b6')).toBe('pink');
  });

  it('warna nyaris tanpa saturasi dianggap netral', () => {
    expect(colorFamily('#000000')).toBe('netral');
    expect(colorFamily('#ffffff')).toBe('netral');
    expect(colorFamily('#6b7280')).toBe('netral');
  });

  it('krem terang dibaca sebagai emas & krem, bukan netral', () => {
    expect(colorFamily('#f5e6c8')).toBe('kuning');
  });

  it('hex rusak menghasilkan null, bukan tebakan', () => {
    expect(colorFamily('not-a-color')).toBeNull();
  });
});

describe('colorFamilies', () => {
  it('menggabungkan keluarga unik dari banyak hex', () => {
    expect(colorFamilies(['#8c2f39', '#8a2b34', '#1e3a5f'])).toEqual(['merah', 'biru']);
  });

  it('menjaga urutan kemunculan, bukan urutan abjad', () => {
    expect(colorFamilies(['#1e3a5f', '#8c2f39'])).toEqual(['biru', 'merah']);
  });

  it('mengabaikan hex asing', () => {
    expect(colorFamilies(['#8c2f39', 'xyz'])).toEqual(['merah']);
  });
});

describe('COLOR_CHIPS', () => {
  it('setiap chip punya swatch hex yang valid', () => {
    for (const chip of COLOR_CHIPS) {
      expect(parseHex(chip.swatch), chip.id).not.toBeNull();
    }
  });

  it('id chip cocok dengan COLOR_IDS', () => {
    expect(COLOR_IDS.size).toBe(COLOR_CHIPS.length);
    for (const chip of COLOR_CHIPS) expect(COLOR_IDS.has(chip.id)).toBe(true);
  });
});
