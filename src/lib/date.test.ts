import { describe, expect, it } from 'vitest';
import {
  countdownParts,
  eventEndDate,
  eventStartDate,
  formatEventDate,
  formatEventTime,
} from '@/lib/date';
import { buildGoogleCalendarUrl, buildIcs, icsFileName } from '@/lib/ics/build';

const timing = { date: '2027-06-12', start: '08:00', end: '10:00', tz: 'WIB' as const };

describe('event timing', () => {
  it('menghitung tanggal mulai sesuai zona waktu', () => {
    const start = eventStartDate(timing);
    expect(start?.toISOString()).toBe('2027-06-12T01:00:00.000Z'); // 08:00 WIB
  });

  it('mendukung WITA dan WIT', () => {
    expect(eventStartDate({ ...timing, tz: 'WITA' })?.toISOString()).toBe(
      '2027-06-12T00:00:00.000Z',
    );
    expect(eventStartDate({ ...timing, tz: 'WIT' })?.toISOString()).toBe(
      '2027-06-11T23:00:00.000Z',
    );
  });

  it('memberi durasi 2 jam bila jam selesai kosong/tidak valid', () => {
    const start = eventStartDate({ ...timing, end: '' });
    const end = eventEndDate({ ...timing, end: '' });
    expect(end && start ? (end.getTime() - start.getTime()) / 3600000 : 0).toBe(2);
  });

  it('mengembalikan null untuk tanggal tidak valid', () => {
    expect(eventStartDate({ ...timing, date: '12-06-2027' })).toBeNull();
  });

  it('memformat tanggal & jam bahasa Indonesia', () => {
    expect(formatEventDate(timing)).toContain('Juni 2027');
    expect(formatEventTime(timing)).toBe('08:00 – 10:00 WIB');
    expect(formatEventTime({ ...timing, end: '' })).toBe('08:00 – selesai WIB');
  });
});

describe('countdownParts', () => {
  it('menghitung sisa waktu', () => {
    const target = new Date('2027-06-12T01:00:00.000Z');
    const now = new Date('2027-06-10T00:59:52.000Z');
    expect(countdownParts(target, now)).toEqual({
      days: 2,
      hours: 0,
      minutes: 0,
      seconds: 8,
      finished: false,
    });
  });

  it('menandai selesai setelah acara lewat', () => {
    const target = new Date('2027-06-12T01:00:00.000Z');
    expect(countdownParts(target, new Date('2027-06-12T02:00:00.000Z')).finished).toBe(true);
    expect(countdownParts(null, new Date()).finished).toBe(true);
  });
});

describe('ICS & Google Calendar', () => {
  const input = {
    uid: 'akad-2027-06-12',
    title: 'Akad Nikah',
    timing,
    venue: 'Masjid Al-Ikhlas',
    address: 'Jl. Melati No. 12, Bandung',
    description: 'Mohon hadir tepat waktu',
  };

  it('membuat file .ics dengan DTSTART/DTEND WIB yang benar', () => {
    const ics = buildIcs(input, new Date('2027-01-01T00:00:00.000Z'));
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART:20270612T010000Z');
    expect(ics).toContain('DTEND:20270612T030000Z');
    expect(ics).toContain('SUMMARY:Akad Nikah');
    expect(ics).toContain('END:VCALENDAR');
  });

  it('meng-escape karakter khusus dan memecah baris panjang', () => {
    const ics = buildIcs(
      { ...input, title: 'Akad; Nikah, Resepsi', address: 'a'.repeat(120) },
      new Date('2027-01-01T00:00:00.000Z'),
    );
    expect(ics).toContain('SUMMARY:Akad\\; Nikah\\, Resepsi');
    const longLines = ics.split('\r\n').filter((line) => line.length > 74);
    expect(longLines).toHaveLength(0);
  });

  it('membuat tautan Google Calendar', () => {
    const url = buildGoogleCalendarUrl(input);
    expect(url.startsWith('https://calendar.google.com/calendar/render?')).toBe(true);
    expect(url).toContain('dates=20270612T010000Z%2F20270612T030000Z');
    expect(url).toContain('ctz=Asia%2FJakarta');
  });

  it('nama file .ics rapi', () => {
    expect(icsFileName('Akad Nikah')).toBe('akad-nikah.ics');
    expect(icsFileName('***')).toBe('acara.ics');
  });
});
