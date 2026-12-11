import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { PrintButton } from '@/components/checkin/PrintButton';
import { loadInvitationForDashboard } from '@/features/invitations/load';
import { getUserRepositories } from '@/lib/repositories/server';
import { normalizeQrToken } from '@/lib/checkin/logic';

export const metadata: Metadata = {
  title: 'Kartu QR tamu',
  robots: { index: false, follow: false },
};

/** Batas aman agar satu halaman tidak menghasilkan ratusan data URL sekaligus. */
const MAX_TICKETS = 120;

/**
 * Kartu QR massal untuk check-in hari H (Fase 20A).
 *
 * QR berisi token acak per tamu (`qr_token`), bukan tautan undangan — jadi
 * kartu yang tersebar tidak membuka tautan personal tamu lain.
 * Pencetakan memakai dialog cetak peramban (tanpa menambah pustaka PDF).
 */
export default async function TicketsPage({ params }: { params: Promise<{ inv: string }> }) {
  const { inv } = await params;
  const { invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  const repositories = await getUserRepositories();
  const actor = { id: invitation.ownerId, role: 'client' as const };
  const guests = await repositories.guests.list(actor, invitation.id);
  const shown = guests.slice(0, MAX_TICKETS);

  const tickets = await Promise.all(
    shown.map(async (guest) => {
      const token = normalizeQrToken(guest.qrToken);
      const dataUrl = token
        ? await QRCode.toDataURL(token, {
            errorCorrectionLevel: 'M',
            margin: 1,
            width: 320,
            color: { dark: '#111111', light: '#ffffff' },
          }).catch(() => null)
        : null;
      return { guest, dataUrl };
    }),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 print:hidden">
        <div>
          <Link
            href={`/configuration/${invitation.id}/checkin`}
            className="text-muted text-xs underline-offset-4 hover:underline"
          >
            ← Buku tamu hari H
          </Link>
          <h1 className="font-display mt-1 text-xl">Kartu QR tamu</h1>
          <p className="text-muted text-xs">
            {guests.length} tamu. Cetak lalu potong — usher memindai QR ini di pintu masuk.
            {guests.length > MAX_TICKETS ? ` Halaman ini menampilkan ${MAX_TICKETS} pertama.` : ''}
          </p>
        </div>
        <PrintButton />
      </div>

      <ul
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 print:grid-cols-3"
        data-testid="ticket-grid"
      >
        {tickets.map(({ guest, dataUrl }) => (
          <li
            key={guest.id}
            data-testid={`ticket-${guest.id}`}
            className="break-inside-avoid rounded-xl border border-black/10 bg-white p-3 text-center"
          >
            {dataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- data URL hasil QR, bukan aset statis
              <img
                src={dataUrl}
                alt={`QR ${guest.name}`}
                width={160}
                height={160}
                className="mx-auto h-32 w-32"
              />
            ) : (
              <p className="text-muted py-10 text-[0.62rem]">QR tidak tersedia</p>
            )}
            <p className="mt-1 truncate text-[0.72rem] font-semibold">{guest.name}</p>
            <p className="text-muted text-[0.58rem]">{guest.code}</p>
            <p className="text-muted mt-0.5 truncate font-mono text-[0.5rem]">{guest.qrToken}</p>
          </li>
        ))}
      </ul>

      {guests.length === 0 ? (
        <p className="text-muted text-sm">Belum ada tamu. Tambahkan tamu dulu di Daftar tamu.</p>
      ) : null}
    </div>
  );
}
