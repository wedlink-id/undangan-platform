import { describe, expect, it } from 'vitest';
import { isDesignLocked } from '@/features/invitations/design-lock';

describe('kunci desain oleh vendor (docs/17 §2)', () => {
  const client = { id: 'client-1', role: 'client' as const };
  const vendor = { id: 'vendor-1', role: 'reseller' as const };

  it('klien langsung (tanpa vendor) tidak pernah dikunci', () => {
    expect(isDesignLocked({ actor: client, vendorId: null, allowClientDesign: false })).toBe(false);
  });

  it('mengunci klien hanya bila vendor mematikannya', () => {
    expect(isDesignLocked({ actor: client, vendorId: 'vendor-1', allowClientDesign: false })).toBe(
      true,
    );
    expect(isDesignLocked({ actor: client, vendorId: 'vendor-1', allowClientDesign: true })).toBe(
      false,
    );
  });

  it('vendor pemilik undangan dan super admin tetap boleh mengubah desain', () => {
    expect(isDesignLocked({ actor: vendor, vendorId: 'vendor-1', allowClientDesign: false })).toBe(
      false,
    );
    expect(
      isDesignLocked({
        actor: { id: 'admin', role: 'super_admin' },
        vendorId: 'vendor-1',
        allowClientDesign: false,
      }),
    ).toBe(false);
  });

  it('bila data vendor tidak diketahui, anggap tidak dikunci', () => {
    expect(
      isDesignLocked({ actor: client, vendorId: 'vendor-1', allowClientDesign: undefined }),
    ).toBe(false);
  });
});
