import { describe, expect, it } from 'vitest';
import { cn, normalizePhone, slugify, truncate, waLink } from '@/lib/utils';

describe('cn', () => {
  it('menggabungkan class dan menyelesaikan konflik Tailwind', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
    expect(cn('text-sm', false, undefined, 'font-bold')).toBe('text-sm font-bold');
  });
});

describe('normalizePhone', () => {
  it('mengubah 08xx menjadi 628xx', () => {
    expect(normalizePhone('08123456789')).toBe('628123456789');
  });

  it('menerima format +62 dengan spasi/tanda hubung', () => {
    expect(normalizePhone('+62 812-3456-789')).toBe('628123456789');
  });

  it('menerima format 8xx tanpa nol depan', () => {
    expect(normalizePhone('8123456789')).toBe('628123456789');
  });

  it('mengembalikan string kosong bila tidak ada digit', () => {
    expect(normalizePhone('tidak ada')).toBe('');
  });
});

describe('waLink', () => {
  it('membuat link wa.me dengan pesan ter-encode', () => {
    expect(waLink('0812 3456 789', 'Halo & selamat')).toBe(
      'https://wa.me/628123456789?text=Halo%20%26%20selamat',
    );
  });

  it('tetap membuat link bila nomor kosong', () => {
    expect(waLink('', 'Halo')).toBe('https://wa.me/?text=Halo');
  });
});

describe('slugify', () => {
  it('mengubah nama menjadi slug URL', () => {
    expect(slugify('Laras & Bima — The Wedding')).toBe('laras-bima-the-wedding');
  });

  it('menghapus aksen dan spasi berlebih', () => {
    expect(slugify('  Café   Crème  ')).toBe('cafe-creme');
  });
});

describe('truncate', () => {
  it('tidak memotong teks pendek', () => {
    expect(truncate('Budi', 10)).toBe('Budi');
  });

  it('memotong teks panjang dan menambah elipsis', () => {
    expect(truncate('Bapak Budi Santoso', 8)).toBe('Bapak B…');
  });

  it('aman untuk panjang nol/negatif', () => {
    expect(truncate('Budi', 0)).toBe('');
    expect(truncate('Budi', -1)).toBe('');
  });
});
