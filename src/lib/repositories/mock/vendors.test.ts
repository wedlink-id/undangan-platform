import { beforeEach, describe, expect, it } from 'vitest';
import { getRepositories, setRepositoriesForTesting } from '@/lib/repositories';
import { RESELLER_ID } from '@/lib/repositories/mock/data';

const reseller = { id: RESELLER_ID, role: 'reseller' as const };

describe('vendors repository (mock)', () => {
  beforeEach(() => {
    setRepositoriesForTesting(null);
  });

  it('vendor melihat profil usahanya sendiri', async () => {
    const vendor = await getRepositories().vendors.getOwn(reseller);
    expect(vendor?.slug).toBe('nusantara-wedding');
    expect(vendor?.businessName.length).toBeGreaterThan(0);
  });

  it('klien tidak punya profil vendor', async () => {
    const client = { id: '44444444-4444-4444-8444-444444444444', role: 'client' as const };
    expect(await getRepositories().vendors.getOwn(client)).toBeNull();
  });

  it('menolak pembuatan profil oleh peran klien', async () => {
    const client = { id: '44444444-4444-4444-8444-444444444444', role: 'client' as const };
    await expect(
      getRepositories().vendors.create(client, { businessName: 'Usaha Nakal', slug: 'nakal' }),
    ).rejects.toThrow(/vendor/i);
  });

  it('slug usaha dicek ketersediaannya', async () => {
    const repositories = getRepositories();
    expect(await repositories.vendors.isSlugAvailable('nama-baru')).toBe(true);
    expect(await repositories.vendors.isSlugAvailable('nusantara-wedding')).toBe(false);
  });

  it('harga jual tersimpan per paket dan bisa diperbarui', async () => {
    const repositories = getRepositories();
    const saved = await repositories.vendors.setPrice(reseller, 'premium', 165_000);
    expect(saved.sellPrice).toBe(165_000);

    const prices = await repositories.vendors.listPrices(reseller);
    expect(prices.find((price) => price.plan === 'premium')?.sellPrice).toBe(165_000);

    await repositories.vendors.setPrice(reseller, 'premium', 175_000);
    const updated = await repositories.vendors.listPrices(reseller);
    expect(updated.filter((price) => price.plan === 'premium')).toHaveLength(1);
    expect(updated.find((price) => price.plan === 'premium')?.sellPrice).toBe(175_000);
  });

  it('profil usaha tersimpan tanpa mengubah slug', async () => {
    const repositories = getRepositories();
    const before = await repositories.vendors.getOwn(reseller);
    await repositories.vendors.update(reseller, {
      businessName: 'Nusantara Wedding Baru',
      whatsapp: '6281234567890',
      welcomeText: 'Siap membantu.',
    });
    const after = await repositories.vendors.getOwn(reseller);
    expect(after?.businessName).toBe('Nusantara Wedding Baru');
    expect(after?.whatsapp).toBe('6281234567890');
    expect(after?.slug).toBe(before?.slug);
  });

  it('vendor publik hanya berisi kolom aman untuk undangan bertanda vendor', async () => {
    const repositories = getRepositories();
    const invitations = await repositories.invitations.list(reseller);
    const withVendor = invitations.find((invitation) => invitation.vendorId);
    expect(withVendor).toBeDefined();

    const publicVendor = await repositories.vendors.getPublicByInvitation(withVendor!.id);
    expect(publicVendor).not.toBeNull();
    expect(Object.keys(publicVendor ?? {}).sort()).toEqual(
      ['businessName', 'instagram', 'logoUrl', 'slug', 'whatsapp'].sort(),
    );
  });
});
