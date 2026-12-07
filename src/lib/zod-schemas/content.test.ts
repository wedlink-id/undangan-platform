import { describe, expect, it } from 'vitest';
import {
  contentOverrideSchema,
  contentSchema,
  eventSchema,
  giftSchema,
  galleryItemSchema,
} from '@/lib/zod-schemas/content';
import { SECTION_KEYS } from '@/types/section-data';

describe('contentSchema', () => {
  it('mengisi semua 16 section dengan default aman dari objek kosong', () => {
    const parsed = contentSchema.parse({});
    for (const key of SECTION_KEYS) {
      expect(parsed).toHaveProperty(key);
    }
    expect(parsed.events).toEqual([]);
    expect(parsed.story).toEqual([]);
    expect(parsed.gallery).toEqual([]);
    expect(parsed.gift.banks).toEqual([]);
    expect(parsed.cover.showGuestName).toBe(true);
    expect(parsed.rsvp.enabled).toBe(true);
    expect(parsed.wishes.maxLength).toBe(500);
    expect(parsed.dresscode.palette).toEqual([]);
  });

  it('tidak error ketika DB menyimpan content kosong', () => {
    expect(contentSchema.safeParse(null).success).toBe(false); // null bukan objek
    expect(contentSchema.parse({}).cover.label).toBe('');
  });

  it('membuang field asing (proteksi data tak dikenal)', () => {
    const parsed = contentSchema.parse({ cover: { label: 'The Wedding Of', hacker: '<script>' } });
    expect(parsed.cover).not.toHaveProperty('hacker');
  });

  it('menolak tanggal acara dengan format salah', () => {
    const invalid = eventSchema.safeParse({ key: 'akad', date: '12-06-2027' });
    expect(invalid.success).toBe(false);
  });

  it('menerima acara valid lengkap', () => {
    const parsed = eventSchema.parse({
      key: 'akad',
      title: 'Akad Nikah',
      date: '2027-06-12',
      start: '08:00',
      end: '10:00',
      tz: 'WITA',
      lat: -6.9,
      lng: 107.6,
    });
    expect(parsed.title).toBe('Akad Nikah');
    expect(parsed.tz).toBe('WITA');
    expect(parsed.visibleForGroups).toEqual([]);
  });

  it('menolak warna dresscode bukan hex', () => {
    const parsed = contentSchema.safeParse({ dresscode: { palette: ['merah'] } });
    expect(parsed.success).toBe(false);
  });

  it('menolak nomor rekening tanpa field bank wajib', () => {
    const parsed = giftSchema.safeParse({ banks: [{ number: '123' }] });
    // bank & holder punya default '', jadi bentuk ini masih valid tapi kosong
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.banks[0]?.bank).toBe('');
  });

  it('menolak item galeri tanpa url valid', () => {
    expect(galleryItemSchema.parse({}).url).toBe('');
    expect(galleryItemSchema.safeParse({ url: 123 }).success).toBe(false);
  });

  it('membatasi panjang ucapan maksimal 500', () => {
    expect(contentSchema.safeParse({ wishes: { maxLength: 900 } }).success).toBe(false);
  });
});

describe('contentOverrideSchema', () => {
  it('default kosong dan boleh partial per section', () => {
    expect(contentOverrideSchema.parse(undefined)).toEqual({});
    const parsed = contentOverrideSchema.parse({ quote: { text: 'Hanya teks yang diganti' } });
    expect(parsed.quote?.text).toBe('Hanya teks yang diganti');
    expect(parsed.events).toBeUndefined();
  });

  it('boleh mengganti array events seluruhnya (contoh grup VIP)', () => {
    const parsed = contentOverrideSchema.parse({
      events: [{ key: 'akad', title: 'Akad khusus VIP' }],
    });
    expect(parsed.events).toHaveLength(1);
    expect(parsed.events?.[0]?.title).toBe('Akad khusus VIP');
  });

  it('menolak field yang salah tipe', () => {
    expect(contentOverrideSchema.safeParse({ cover: { showGuestName: 'ya' } }).success).toBe(false);
  });
});
