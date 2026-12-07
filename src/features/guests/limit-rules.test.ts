import { describe, expect, it } from 'vitest';
import { checkAddGuest } from '@/features/guests/limit-rules';
import type { PlanRecord } from '@/types/dto';

const plan: PlanRecord = {
  id: 'plan-premium',
  tier: 'premium',
  name: 'Premium',
  price: 110000,
  priceBefore: 160000,
  galleryLimit: 10,
  guestLimit: 3,
  features: {},
  isActive: true,
  sortOrder: 2,
};

const existing = [{ name: 'Bapak Budi Santoso' }, { name: 'Ibu Ratna Dewi' }];

describe('checkAddGuest (aturan server action)', () => {
  it('menerima tamu baru yang valid', () => {
    expect(checkAddGuest({ plan, existing, input: { name: 'Saudara Adi', paxLimit: 2 } })).toEqual({
      ok: true,
    });
  });

  it('menolak nama kosong / terlalu panjang', () => {
    const empty = checkAddGuest({ plan, existing, input: { name: '   ', paxLimit: 2 } });
    expect(empty.ok).toBe(false);
    if (!empty.ok) {
      expect(empty.code).toBe('invalid');
      expect(empty.errors).toContain('Nama tamu wajib diisi.');
    }

    const long = checkAddGuest({ plan, existing, input: { name: 'a'.repeat(121), paxLimit: 2 } });
    expect(long.ok).toBe(false);
  });

  it('menolak pax limit di luar 1–20', () => {
    expect(checkAddGuest({ plan, existing, input: { name: 'Tamu A', paxLimit: 0 } }).ok).toBe(
      false,
    );
    expect(checkAddGuest({ plan, existing, input: { name: 'Tamu A', paxLimit: 21 } }).ok).toBe(
      false,
    );
    expect(checkAddGuest({ plan, existing, input: { name: 'Tamu A', paxLimit: 6 } }).ok).toBe(true);
  });

  it('mendeteksi duplikat tanpa membedakan huruf besar/kecil', () => {
    const result = checkAddGuest({
      plan,
      existing: [{ name: 'Bapak Budi Santoso' }],
      input: { name: '  bapak budi santoso ', paxLimit: 2 },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('duplicate');
  });

  it('menolak saat batas paket tercapai (validasi server, bukan hanya UI)', () => {
    const result = checkAddGuest({
      plan,
      existing: [{ name: 'Tamu 1' }, { name: 'Tamu 2' }, { name: 'Tamu 3' }],
      input: { name: 'Tamu 4', paxLimit: 2 },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('limit_reached');
      expect(result.errors[0]).toContain('Premium');
    }
  });
});
