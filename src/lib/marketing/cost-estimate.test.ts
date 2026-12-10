import { describe, expect, it } from 'vitest';
import {
  costAddons,
  estimateCost,
  parseAddonPrice,
  type CostAddon,
} from '@/lib/marketing/cost-estimate';

const addons: CostAddon[] = [
  { id: 'buku-tamu', label: 'Buku tamu digital', description: '', price: 150_000, envKey: 'A' },
  { id: 'reveal-date', label: 'Reveal Date', description: '', price: 25_000, envKey: 'B' },
  { id: 'domain', label: 'Domain sendiri', description: '', price: null, envKey: 'C' },
];

describe('parseAddonPrice', () => {
  it('mengosongkan nilai yang belum ditetapkan', () => {
    expect(parseAddonPrice(undefined)).toBeNull();
    expect(parseAddonPrice('')).toBeNull();
    expect(parseAddonPrice('   ')).toBeNull();
    expect(parseAddonPrice('0')).toBeNull();
    expect(parseAddonPrice('-5')).toBeNull();
    expect(parseAddonPrice('bukan-angka')).toBeNull();
  });

  it('membaca angka dengan pemisah ribuan', () => {
    expect(parseAddonPrice('25000')).toBe(25_000);
    expect(parseAddonPrice('25.000')).toBe(25_000);
    expect(parseAddonPrice(' 150000 ')).toBe(150_000);
  });
});

describe('costAddons', () => {
  it('hanya mengisi harga yang variabel env-nya ada', () => {
    const result = costAddons({
      NEXT_PUBLIC_ADDON_REVEAL_DATE_PRICE: '25000',
    });
    const byId = Object.fromEntries(result.map((addon) => [addon.id, addon.price]));
    expect(byId['reveal-date']).toBe(25_000);
    expect(byId['buku-tamu']).toBeNull();
    expect(byId.domain).toBeNull();
  });

  it('selalu mengembalikan tiga add-on dengan envKey terdokumentasi', () => {
    const result = costAddons({});
    expect(result.map((addon) => addon.id)).toEqual(['buku-tamu', 'reveal-date', 'domain']);
    expect(result.every((addon) => addon.envKey.startsWith('NEXT_PUBLIC_ADDON_'))).toBe(true);
  });
});

describe('estimateCost', () => {
  it('paket saja + biaya admin', () => {
    const result = estimateCost({
      planPrice: 149_000,
      selectedAddonIds: [],
      addons,
      adminFee: 5_500,
    });
    expect(result.subtotal).toBe(149_000);
    expect(result.adminFee).toBe(5_500);
    expect(result.total).toBe(154_500);
    expect(result.addonLines).toEqual([]);
  });

  it('menjumlahkan add-on berharga dan memisahkan yang belum berharga', () => {
    const result = estimateCost({
      planPrice: 149_000,
      selectedAddonIds: ['buku-tamu', 'domain'],
      addons,
      adminFee: 5_500,
    });
    expect(result.addonLines.map((line) => line.id)).toEqual(['buku-tamu']);
    expect(result.unavailableAddonIds).toEqual(['domain']);
    expect(result.subtotal).toBe(299_000);
    expect(result.total).toBe(304_500);
  });

  it('mengabaikan id add-on yang tidak dikenal', () => {
    const result = estimateCost({
      planPrice: 99_000,
      selectedAddonIds: ['tidak-ada'],
      addons,
      adminFee: 0,
    });
    expect(result.addonLines).toEqual([]);
    expect(result.unavailableAddonIds).toEqual([]);
    expect(result.total).toBe(99_000);
  });

  it('harga negatif dianggap nol dan biaya admin dibulatkan', () => {
    const result = estimateCost({
      planPrice: -50_000,
      selectedAddonIds: ['reveal-date'],
      addons: [
        { id: 'reveal-date', label: 'Reveal Date', description: '', price: 25_000, envKey: 'B' },
      ],
      adminFee: 5_499.6,
    });
    expect(result.planPrice).toBe(0);
    expect(result.adminFee).toBe(5_500);
    expect(result.total).toBe(30_500);
  });
});
