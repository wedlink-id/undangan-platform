import Link from 'next/link';
import { isFormLocked, planLabelOf } from '@/lib/dashboard/menu';
import type { SubMenuItem } from '@/lib/dashboard/menu';
import type { PlanTier } from '@/types/dto';

const TITLE: Record<string, { title: string; description: string; icon: string }> = {
  daftar: {
    title: 'Daftar tamu',
    description: 'Kirim undangan bernama, kode personal, dan tautan WhatsApp.',
    icon: '👥',
  },
  private: {
    title: 'Private',
    description: 'Hanya tamu terdaftar yang bisa membuka undangan.',
    icon: '🔒',
  },
  versi: {
    title: 'Versi',
    description: 'Isi berbeda per kelompok tamu.',
    icon: '🗂️',
  },
  kehadiran: {
    title: 'Kehadiran',
    description: 'Siapa hadir, berapa orang, siapa yang belum menjawab.',
    icon: '✅',
  },
  'buku-tamu': {
    title: 'Buku tamu',
    description: 'Pindai QR tamu dan catat kehadiran hari H.',
    icon: '📖',
  },
  meja: {
    title: 'Meja & Menu',
    description: 'Denah meja dan pilihan menu saat RSVP.',
    icon: '🍽️',
  },
  hadiah: {
    title: 'Hadiah',
    description: 'Rekening, e-wallet, dan QRIS untuk tanda kasih tamu.',
    icon: '🎁',
  },
  ucapan: {
    title: 'Ucapan',
    description: 'Daftar doa & ucapan, plus moderasi kata.',
    icon: '💌',
  },
  camera: {
    title: 'Disposable camera',
    description: 'Foto candid dari HP tamu.',
    icon: '📷',
  },
};

/**
 * Grid 9 kartu fitur Tamu (docs/15 §4). Kartu yang terkunci menampilkan paket
 * minimum, yang belum dibangun menampilkan "Segera hadir" — semuanya tetap
 * tautan ke sub-halaman yang menjelaskan statusnya, bukan tautan mati.
 */
export function GuestsCards({
  forms,
  plan,
  invitationId,
  counts,
}: {
  forms: SubMenuItem[];
  plan: PlanTier;
  invitationId: string;
  counts: { registered: number; attending: number; wishes: number };
}) {
  return (
    <section aria-labelledby="guest-cards-title" className="space-y-2">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 id="guest-cards-title" className="font-display text-2xl leading-tight">
            Kelola tamu
          </h1>
          <p className="text-muted text-sm">
            {counts.registered} tamu terdaftar · {counts.attending} konfirmasi hadir ·{' '}
            {counts.wishes} ucapan
          </p>
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3" data-testid="guest-cards">
        {forms.map((form) => {
          const meta = TITLE[form.key] ?? { title: form.key, description: '', icon: '•' };
          const locked = isFormLocked(form, plan);
          // Buku tamu hari H sudah bisa dipakai (Fase 20A) meski fitur lain di
          // panel ini belum dibangun.
          const available = form.key === 'buku-tamu';
          const badge = available
            ? 'Hari H'
            : form.soon
              ? 'Segera hadir'
              : locked
                ? `🔒 ${planLabelOf(form.minPlan as PlanTier)}`
                : form.key === 'daftar'
                  ? `${counts.registered} tamu`
                  : form.key === 'kehadiran'
                    ? `${counts.attending} hadir`
                    : form.key === 'ucapan'
                      ? `${counts.wishes} ucapan`
                      : null;

          return (
            <li key={form.key}>
              <Link
                href={
                  available
                    ? `/configuration/${invitationId}/checkin`
                    : `/configuration/${invitationId}?menu=guests&form=${form.key}`
                }
                data-testid={`guest-card-${form.key}`}
                data-locked={locked ? 'true' : undefined}
                data-soon={form.soon && !available ? 'true' : undefined}
                className="flex h-full flex-col gap-1 rounded-2xl border border-black/5 bg-white p-3 shadow-sm transition-shadow hover:shadow-md"
              >
                <span aria-hidden="true" className="text-lg leading-none">
                  {meta.icon}
                </span>
                <span className="text-xs font-semibold">{meta.title}</span>
                <span className="text-muted text-[0.66rem] leading-snug">{meta.description}</span>
                {badge ? (
                  <span className="text-muted mt-auto pt-1 text-[0.58rem] font-semibold tracking-wide uppercase">
                    {badge}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
