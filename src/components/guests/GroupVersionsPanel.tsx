'use client';

import { useRouter } from 'next/navigation';
import { GroupsPanel } from '@/components/guests/GroupsPanel';
import { Card } from '@/components/ui/card';
import type { GuestDTO, GuestGroupDTO, InvitationDTO } from '@/types/dto';

/**
 * Tamu → Versi (Fase 16, paket Luxury).
 *
 * Versi per kelompok tamu: label cover, acara/tanggal yang tampil, bahasa, dan
 * section yang disembunyikan. Override disimpan di `guest_groups.content_override`
 * dan diterapkan server saat tamu membuka link personalnya.
 */
export function GroupVersionsPanel({
  invitation,
  groups,
  guests,
}: {
  invitation: InvitationDTO;
  groups: GuestGroupDTO[];
  guests: GuestDTO[];
}) {
  const router = useRouter();

  return (
    <div className="space-y-3">
      <Card className="space-y-1" data-testid="group-versions-intro">
        <h2 className="text-sm font-semibold">Versi undangan per kelompok</h2>
        <p className="text-muted text-xs">
          Satu undangan, isi berbeda per kelompok: acara & tanggal yang tampil, bahasa, dan section
          yang disembunyikan. Versi diterapkan di server saat tamu membuka link personalnya.
        </p>
      </Card>
      <GroupsPanel
        invitation={invitation}
        groups={groups}
        guests={guests}
        onChanged={() => router.refresh()}
      />
    </div>
  );
}
