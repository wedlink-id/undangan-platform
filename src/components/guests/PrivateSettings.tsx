'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { setInvitationPrivateAction } from '@/features/invitations/dashboard-actions';
import { Alert, Card } from '@/components/ui/card';
import type { InvitationDTO, PlanRecord } from '@/types/dto';

/**
 * Pengaturan Tamu → Private (Fase 16).
 *
 * Undangan privat hanya bisa dibuka lewat kode tamu; penjagaannya di RPC
 * `public_invitation`, jadi mematikan JavaScript atau memakai URL langsung
 * tetap tidak membuka isi undangan.
 */
export function PrivateSettings({
  invitation,
  plan,
  guestCount,
}: {
  invitation: InvitationDTO;
  plan: PlanRecord;
  guestCount: number;
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(invitation.isPrivate);
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const available = plan.features.privateGuests === true;

  const toggle = (next: boolean): void => {
    setNotice(null);
    startTransition(async () => {
      const result = await setInvitationPrivateAction({
        invitationId: invitation.id,
        isPrivate: next,
      });
      if (result.status === 'saved') {
        setEnabled(next);
        setNotice({ tone: 'success', text: result.message });
        router.refresh();
      } else {
        setNotice({ tone: 'error', text: result.message });
      }
    });
  };

  return (
    <Card className="space-y-3" data-testid="private-settings">
      <div>
        <h2 className="text-sm font-semibold">Undangan privat</h2>
        <p className="text-muted text-xs">
          Hanya tamu yang terdaftar (dengan kode dari link personal) yang bisa membuka undangan.
          Tanpa kode, pengunjung hanya melihat halaman singkat “undangan ini privat” — tanpa nama,
          tanpa isi.
        </p>
      </div>

      {notice ? <Alert tone={notice.tone}>{notice.text}</Alert> : null}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/[0.03] px-3 py-2">
        <div>
          <p className="text-xs font-semibold" data-testid="private-state">
            {enabled ? 'Privat — aktif' : 'Publik — siapa pun dengan tautan bisa membuka'}
          </p>
          <p className="text-muted text-[0.65rem]">{guestCount} tamu terdaftar</p>
        </div>
        <button
          type="button"
          onClick={() => toggle(!enabled)}
          disabled={pending || !available}
          aria-pressed={enabled}
          data-testid="private-toggle"
          className={
            'inline-flex min-h-11 items-center rounded-xl px-3.5 text-xs font-semibold text-white disabled:opacity-50 ' +
            (enabled ? 'bg-black/70' : 'bg-gradient-to-r from-[#e11d48] to-[#fb7185]')
          }
        >
          {enabled ? 'Jadikan publik' : 'Aktifkan privat'}
        </button>
      </div>

      {!available ? (
        <p className="text-[0.7rem] text-amber-800" data-testid="private-locked">
          Tamu private tersedia mulai paket Premium. Paket Anda: {plan.name}.
        </p>
      ) : null}

      {enabled && guestCount === 0 ? (
        <p className="text-[0.7rem] text-amber-800" data-testid="private-empty">
          Belum ada tamu terdaftar. Tambahkan tamu dulu di Daftar tamu, kalau tidak tidak ada yang
          bisa membuka undangan ini.
        </p>
      ) : null}

      <ul className="text-muted list-disc space-y-1 pl-4 text-[0.68rem]">
        <li>Kode tamu diperiksa di server (RPC), bukan hanya di tampilan.</li>
        <li>Tautan umum, mesin pencari, dan ucapan tanpa kode tidak bisa membuka isi.</li>
        <li>Matikan kapan saja agar undangan bisa dibuka siapa pun yang punya tautan.</li>
      </ul>
    </Card>
  );
}
