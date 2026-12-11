import { describe, expect, it } from 'vitest';
import {
  dedupeCheckinQueue,
  hashUsherPin,
  isValidQrToken,
  isValidUsherPin,
  makeQrToken,
  nextArrivalNo,
  normalizeQrToken,
  normalizeUsherPin,
  validateCheckin,
  verifyUsherPin,
  type CheckinGuestLike,
} from '@/lib/checkin/logic';

const guest: CheckinGuestLike = {
  id: 'g1',
  name: 'Budi',
  paxLimit: 2,
  rsvpStatus: 'hadir',
  rsvpPax: 2,
};

describe('makeQrToken', () => {
  it('menghasilkan 32 heksadesimal yang sah dan berbeda tiap panggilan', () => {
    let counter = 0;
    const random = (size: number): Uint8Array =>
      Uint8Array.from({ length: size }, () => counter++ % 256);

    const a = makeQrToken(random);
    const b = makeQrToken(random);
    expect(a).toHaveLength(32);
    expect(a).not.toBe(b);
    expect(isValidQrToken(a)).toBe(true);
  });

  it('memakai crypto asli secara default', () => {
    const token = makeQrToken();
    expect(isValidQrToken(token)).toBe(true);
  });
});

describe('normalizeQrToken', () => {
  it('membersihkan spasi, huruf besar, dan karakter asing', () => {
    expect(normalizeQrToken('  AB-CD\n12 34 ')).toBe('abcd1234');
  });
});

describe('validateCheckin', () => {
  it('memakai jumlah RSVP sebagai default', () => {
    expect(validateCheckin({ guest, alreadyCheckedIn: false })).toEqual({ ok: true, pax: 2 });
  });

  it('menolak tamu yang sudah check-in', () => {
    const result = validateCheckin({ guest, alreadyCheckedIn: true });
    expect(result).toMatchObject({ ok: false, code: 'sudah-checkin' });
  });

  it('menolak jumlah orang melebihi batas undangan', () => {
    expect(validateCheckin({ guest, alreadyCheckedIn: false, pax: 3 })).toMatchObject({
      ok: false,
      code: 'pax-tidak-valid',
    });
  });

  it('menolak jumlah orang nol atau negatif', () => {
    expect(validateCheckin({ guest, alreadyCheckedIn: false, pax: 0 })).toMatchObject({
      ok: false,
    });
    expect(validateCheckin({ guest, alreadyCheckedIn: false, pax: -1 })).toMatchObject({
      ok: false,
    });
  });

  it('membatasi ke batas minimal 1 bila RSVP belum mengisi', () => {
    const result = validateCheckin({
      guest: { ...guest, rsvpPax: null, rsvpStatus: 'belum' },
      alreadyCheckedIn: false,
    });
    expect(result).toEqual({ ok: true, pax: 1 });
  });
});

describe('nextArrivalNo', () => {
  it('mulai dari 1 lalu menaikkan tanpa celah', () => {
    expect(nextArrivalNo([])).toBe(1);
    expect(nextArrivalNo([{ arrivalNo: 1 }, { arrivalNo: 2 }])).toBe(3);
    expect(nextArrivalNo([{ arrivalNo: 5 }])).toBe(6);
  });
});

describe('dedupeCheckinQueue', () => {
  const queue = [
    { guestId: 'a', method: 'qr' as const, pax: 1, at: '2026-07-01T10:00:05.000Z' },
    { guestId: 'b', method: 'cari' as const, pax: 2, at: '2026-07-01T10:00:01.000Z' },
    { guestId: 'a', method: 'manual' as const, pax: 1, at: '2026-07-01T10:00:09.000Z' },
    { guestId: '', method: 'qr' as const, pax: 1, at: '2026-07-01T10:00:02.000Z' },
  ];

  it('membuang duplikat (yang terlama dipertahankan) dan tamu tanpa id', () => {
    const result = dedupeCheckinQueue([], queue);
    expect(result.map((item) => item.guestId)).toEqual(['b', 'a']);
    expect(result[1]?.method).toBe('qr');
  });

  it('membuang tamu yang sudah tercatat di server', () => {
    const result = dedupeCheckinQueue(['b'], queue);
    expect(result.map((item) => item.guestId)).toEqual(['a']);
  });
});

describe('PIN usher', () => {
  it('hanya menerima 6 digit', () => {
    expect(normalizeUsherPin(' 12a34 56 ')).toBe('123456');
    expect(isValidUsherPin('123456')).toBe(true);
    expect(isValidUsherPin('12345')).toBe(false);
    expect(isValidUsherPin('12345a')).toBe(false);
  });

  it('hash bergantung pada undangan (garam per undangan)', () => {
    const a = hashUsherPin('inv-a', '123456');
    const b = hashUsherPin('inv-b', '123456');
    expect(a).not.toBe(b);
    expect(a).toHaveLength(64);
  });

  it('verifikasi menolak hash kosong, PIN salah, atau PIN tidak sah', () => {
    const hash = hashUsherPin('inv-a', '123456');
    expect(verifyUsherPin('inv-a', '123456', hash)).toBe(true);
    expect(verifyUsherPin('inv-a', '654321', hash)).toBe(false);
    expect(verifyUsherPin('inv-b', '123456', hash)).toBe(false);
    expect(verifyUsherPin('inv-a', '12345', hash)).toBe(false);
    expect(verifyUsherPin('inv-a', '123456', null)).toBe(false);
  });
});
