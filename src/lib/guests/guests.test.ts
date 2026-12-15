import { describe, expect, it } from 'vitest';
import { displayPhone, isValidPhone, normalizePhone } from '@/lib/guests/phone';
import { buildWaLink, guestLink, renderWaTemplate } from '@/lib/guests/whatsapp';
import { makeGuestCode, randomGuestCode } from '@/lib/guests/code';
import {
  filterGuests,
  guestStats,
  guestStatus,
  pageCount,
  sortGuests,
  visibleSlice,
} from '@/lib/guests/table';
import { buildImportPreview, normalizeImportRow } from '@/lib/guests/import';
import type { GuestDTO } from '@/types/dto';

function guest(overrides: Partial<GuestDTO> = {}): GuestDTO {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    invitationId: '55555555-5555-4555-8555-555555555555',
    groupId: null,
    name: 'Tamu',
    salutation: 'Bapak',
    phone: null,
    email: null,
    code: 'kode-1234',
    qrToken: overrides.qrToken ?? 'b'.repeat(32),
    waStatus: overrides.waStatus ?? 'belum',
    waStatusAt: overrides.waStatusAt ?? null,
    paxLimit: 2,
    rsvpStatus: 'pending',
    rsvpPax: null,
    contentOverride: {},
    openedAt: null,
    openCount: 0,
    ...overrides,
  };
}

describe('nomor telepon', () => {
  it('menormalkan 08xx / +62 / 62 / spasi ke 62xx', () => {
    expect(normalizePhone('0812-3456-7890')).toBe('6281234567890');
    expect(normalizePhone('+62 812 3456 7890')).toBe('6281234567890');
    expect(normalizePhone('6281234567890')).toBe('6281234567890');
    expect(normalizePhone('8123456789')).toBe('628123456789');
    expect(normalizePhone('')).toBe('');
    expect(normalizePhone(null)).toBe('');
  });

  it('memvalidasi panjang nomor', () => {
    expect(isValidPhone('081234567890')).toBe(true);
    expect(isValidPhone('12345')).toBe(false);
    expect(isValidPhone('')).toBe(false);
  });

  it('menampilkan kembali dalam format 08xx', () => {
    expect(displayPhone('6281234567890')).toBe('081234567890');
  });
});

describe('template WhatsApp', () => {
  it('mengganti semua variabel', () => {
    const text = renderWaTemplate('Halo {salutation} {nama}, buka {link}', {
      salutation: 'Bapak',
      nama: 'Budi',
      link: 'https://x.test/a/b',
    });
    expect(text).toBe('Halo Bapak Budi, buka https://x.test/a/b');
  });

  it('membiarkan variabel tak dikenal apa adanya', () => {
    expect(renderWaTemplate('{unknown} {nama}', { nama: 'Budi' })).toBe('{unknown} Budi');
  });

  it('membuat link wa.me dengan pesan ter-encode', () => {
    const link = buildWaLink('08123456789', 'Halo & selamat');
    expect(link).toContain('https://wa.me/628123456789?text=');
    expect(link).toContain(encodeURIComponent('Halo & selamat'));
    expect(buildWaLink(null, 'x')).toBeNull();
  });

  it('membuat link personal dari base URL', () => {
    expect(guestLink('https://undangan.test/', 'sinta-rama', 'budi-x5')).toBe(
      'https://undangan.test/sinta-rama/budi-x5',
    );
  });
});

describe('kode tamu', () => {
  it('kode acak memakai awalan nama dan 4 karakter acak', () => {
    const code = randomGuestCode('Bapak Budi Santoso');
    expect(code).toMatch(/^bapakb?-[a-z2-9]{4}$|^bapak-[a-z2-9]{4}$/);
  });

  it('paket luxury memakai slug nama yang unik', () => {
    expect(makeGuestCode('Budi Santoso', { useNameSlug: true })).toBe('budi-santoso');
    expect(makeGuestCode('Budi Santoso', { useNameSlug: true, taken: ['budi-santoso'] })).toBe(
      'budi-santoso-2',
    );
  });

  it('menghindari tabrakan kode acak', () => {
    const first = makeGuestCode('Tamu', { useNameSlug: false });
    const second = makeGuestCode('Tamu', { useNameSlug: false, taken: [first] });
    expect(second).not.toBe(first);
  });
});

describe('tabel tamu', () => {
  const list = [
    guest({ name: 'Budi', phone: '628111', openCount: 2, rsvpStatus: 'hadir', rsvpPax: 2 }),
    guest({ name: 'Ani', code: 'ani-0001', rsvpStatus: 'pending' }),
    guest({ name: 'Cita', code: 'cita-0002', rsvpStatus: 'tidak' }),
  ];

  it('menentukan status dari RSVP & kunjungan', () => {
    expect(guestStatus(list[0]!)).toBe('hadir');
    expect(guestStatus(list[1]!)).toBe('belum-dibuka');
    expect(guestStatus(guest({ openCount: 1 }))).toBe('dibuka');
    expect(guestStatus(list[2]!)).toBe('tidak');
  });

  it('mencari berdasarkan nama, kode, dan nomor', () => {
    expect(filterGuests(list, { search: 'budi' })).toHaveLength(1);
    expect(filterGuests(list, { search: 'cita-0002' })).toHaveLength(1);
    expect(filterGuests(list, { search: '628111' })).toHaveLength(1);
    expect(filterGuests(list, { status: 'rsvp' })).toHaveLength(2);
    expect(filterGuests(list, { status: 'hadir' })).toHaveLength(1);
  });

  it('mengurutkan nama dan status', () => {
    expect(sortGuests(list, 'name').map((item) => item.name)).toEqual(['Ani', 'Budi', 'Cita']);
    expect(sortGuests(list, 'name', 'desc')[0]?.name).toBe('Cita');
    expect(sortGuests(list, 'status')[0]?.name).toBe('Budi');
  });

  it('menghitung statistik', () => {
    const stats = guestStats(list);
    expect(stats).toEqual({ total: 3, opened: 1, pendingRsvp: 1, attending: 1, attendingPax: 2 });
  });

  it('memotong data untuk virtualisasi & paginasi', () => {
    expect(visibleSlice(list, 1, 2).map((item) => item.name)).toEqual(['Ani', 'Cita']);
    expect(visibleSlice(list, 5, 2)).toEqual([]);
    expect(pageCount(1000, 25)).toBe(40);
    expect(pageCount(0, 25)).toBe(1);
  });
});

describe('impor tamu', () => {
  it('memetakan header alternatif (name/phone/jumlah)', () => {
    const row = normalizeImportRow({
      Name: 'Budi',
      Phone: '0812 3456 7890',
      Jumlah: '3',
      Grup: 'Keluarga',
    });
    expect(row.name).toBe('Budi');
    expect(row.phone).toBe('6281234567890');
    expect(row.paxLimit).toBe(3);
    expect(row.groupName).toBe('Keluarga');
  });

  it('menandai baris tidak valid dan duplikat (file & data lama)', () => {
    const preview = buildImportPreview(
      [
        { nama: 'Budi', telepon: '08123456789' },
        { nama: '', telepon: '0812' },
        { nama: 'Budi', telepon: '08123456789' },
        { nama: 'Ani', telepon: '123' },
        { nama: 'Sinta' },
      ],
      [{ name: 'Sinta' }],
    );
    expect(preview.total).toBe(5);
    expect(preview.valid.map((row) => row.name)).toEqual(['Budi']);
    expect(preview.invalid).toHaveLength(2);
    expect(preview.duplicates.map((row) => row.name)).toEqual(['Budi', 'Sinta']);
  });

  it('jumlah default 2 bila kosong/tidak masuk akal', () => {
    expect(normalizeImportRow({ nama: 'A' }).paxLimit).toBe(2);
    expect(normalizeImportRow({ nama: 'A', jumlah: '99' }).paxLimit).toBe(99);
  });
});
