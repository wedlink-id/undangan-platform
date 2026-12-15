import type { InvitationDTO, RepoActor, VendorDTO } from '@/types/dto';

/** Pesan seragam saat desain dikunci vendor (dipakai server action + UI). */
export const DESIGN_LOCK_MESSAGE =
  'Desain undangan ini dikunci oleh vendor Anda. Hubungi vendor untuk mengganti tema, warna, atau urutan section.';

export interface DesignLockInput {
  actor: Pick<RepoActor, 'id' | 'role'>;
  vendorId: string | null | undefined;
  allowClientDesign: boolean | null | undefined;
}

/**
 * Aturan kunci desain (docs/17 §2): vendor boleh melarang klien mengubah desain.
 * Vendor sendiri dan super admin selalu boleh; klien langsung (tanpa vendor)
 * tidak pernah terkena kunci.
 */
export function isDesignLocked(input: DesignLockInput): boolean {
  const { actor, vendorId, allowClientDesign } = input;
  if (!vendorId) return false;
  if (actor.role === 'super_admin') return false;
  if (actor.id === vendorId) return false;
  return allowClientDesign === false;
}

/** Versi async: ambil vendor dari repository lalu evaluasi aturannya. */
export async function resolveDesignLock(
  actor: RepoActor,
  invitation: InvitationDTO,
  loadVendor: (id: string) => Promise<VendorDTO | null>,
): Promise<{ locked: boolean; vendor: VendorDTO | null }> {
  if (!invitation.vendorId || actor.role === 'super_admin' || actor.id === invitation.vendorId) {
    return { locked: false, vendor: null };
  }
  const vendor = await loadVendor(invitation.vendorId).catch(() => null);
  return {
    locked: isDesignLocked({
      actor,
      vendorId: invitation.vendorId,
      allowClientDesign: vendor?.allowClientDesign ?? true,
    }),
    vendor,
  };
}
