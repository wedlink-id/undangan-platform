import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FeatureLinkCard, FeatureSoon } from '@/components/dashboard/panels/FeatureCard';
import { GuestsCards } from '@/components/dashboard/panels/GuestsCards';
import { GuestManager } from '@/components/guests/GuestManager';
import { GroupVersionsPanel } from '@/components/guests/GroupVersionsPanel';
import { PrivateSettings } from '@/components/guests/PrivateSettings';
import { env } from '@/lib/env';
import {
  isFormLocked,
  planLabelOf,
  type MenuDefinition,
  type SubMenuItem,
} from '@/lib/dashboard/menu';
import { DASHBOARD_MENUS } from '@/lib/dashboard/menu';
import { getUserRepositories } from '@/lib/repositories/server';
import type { SessionUser } from '@/lib/auth/session';
import type { GuestDTO, InvitationDTO, WishDTO } from '@/types/dto';

const GUEST_MENU = DASHBOARD_MENUS.find((menu) => menu.key === 'guests') as MenuDefinition;

const CARDS: Array<{
  key: string;
  title: string;
  description: string;
  icon: string;
}> = [
  {
    key: 'daftar',
    title: 'Daftar tamu',
    description: 'Kirim undangan bernama ke tiap tamu, lengkap dengan kode personal.',
    icon: '👥',
  },
  {
    key: 'private',
    title: 'Private',
    description: 'Hanya tamu terdaftar yang bisa membuka undangan.',
    icon: '🔒',
  },
  {
    key: 'versi',
    title: 'Versi',
    description: 'Isi berbeda per kelompok tamu: acara, bahasa, atau section.',
    icon: '🗂️',
  },
  {
    key: 'kehadiran',
    title: 'Kehadiran',
    description: 'Siapa hadir, berapa orang, dan siapa yang belum menjawab.',
    icon: '✅',
  },
  {
    key: 'buku-tamu',
    title: 'Buku tamu',
    description: 'Pindai QR tamu di pintu masuk dan catat kehadiran hari H.',
    icon: '📖',
  },
  {
    key: 'meja',
    title: 'Meja & Menu',
    description: 'Denah meja dan pilihan menu yang tampil saat tamu RSVP.',
    icon: '🍽️',
  },
  {
    key: 'hadiah',
    title: 'Hadiah',
    description: 'Rekening, e-wallet, dan QRIS tujuan tanda kasih tamu.',
    icon: '🎁',
  },
  {
    key: 'ucapan',
    title: 'Ucapan',
    description: 'Daftar doa & ucapan tamu, plus moderasi kata.',
    icon: '💌',
  },
  {
    key: 'camera',
    title: 'Disposable camera',
    description: 'Foto candid dari HP tamu, terkumpul otomatis.',
    icon: '📷',
  },
];

function cardOf(form: SubMenuItem): (typeof CARDS)[number] {
  return CARDS.find((card) => card.key === form.key) ?? (CARDS[0] as (typeof CARDS)[number]);
}

/**
 * Panel Tamu (docs/15 §4): halaman kartu fitur dengan badge paket, dan tiap
 * kartu punya sub-halaman sendiri. Yang sudah ada (tabel, impor, grup, link WA)
 * tetap di "Daftar tamu"; fitur yang belum dibangun ditandai dengan jelas.
 */
export async function GuestsPanel({
  session,
  invitation,
  formKey,
}: {
  session: SessionUser;
  invitation: InvitationDTO;
  formKey: string;
}) {
  const repositories = await getUserRepositories();
  const actor = { id: session.id, role: session.role };
  const [guests, groups, plan, wishes] = await Promise.all([
    repositories.guests.list(actor, invitation.id).catch((): GuestDTO[] => []),
    repositories.guestGroups.listGroups(actor, invitation.id).catch(() => []),
    repositories.plans.get(invitation.plan),
    repositories.wishes.listAll(actor, invitation.id).catch((): WishDTO[] => []),
  ]);
  if (!plan) notFound();

  const form = GUEST_MENU.forms.find((item) => item.key === formKey) ?? GUEST_MENU.forms[0];
  if (!form) return null;

  const card = cardOf(form);
  const locked = isFormLocked(form, invitation.plan);
  const attending = guests.filter((guest) => guest.rsvpStatus === 'hadir');

  if (form.key === 'daftar') {
    return (
      <div className="space-y-3">
        <GuestsCards
          forms={GUEST_MENU.forms}
          plan={invitation.plan}
          invitationId={invitation.id}
          counts={{ registered: guests.length, attending: attending.length, wishes: wishes.length }}
        />
        <GuestManager
          invitation={invitation}
          plan={plan}
          initialGuests={guests}
          initialGroups={groups}
          publicBaseUrl={env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')}
        />
      </div>
    );
  }

  if (locked || form.soon) {
    return (
      <FeatureSoon
        testId={`guest-feature-${form.key}`}
        title={card.title}
        description={card.description}
        bullets={SOON_BULLETS[form.key] ?? []}
        requiredPlan={locked ? planLabelOf(form.minPlan as never) : undefined}
        planLabel={planLabelOf(invitation.plan)}
      />
    );
  }

  if (form.key === 'versi') {
    return <GroupVersionsPanel invitation={invitation} groups={groups} guests={guests} />;
  }

  if (form.key === 'private') {
    return <PrivateSettings invitation={invitation} plan={plan} guestCount={guests.length} />;
  }

  if (form.key === 'kehadiran') {
    return <AttendanceSummary guests={guests} attending={attending} />;
  }

  if (form.key === 'hadiah') {
    return (
      <GiftSummary
        invitation={invitation}
        giftEnabled={plan.features.gift === true}
        planLabel={planLabelOf(invitation.plan)}
      />
    );
  }

  if (form.key === 'ucapan') {
    return (
      <FeatureLinkCard
        title="Ucapan & doa"
        description="Semua doa dan ucapan tamu masuk ke daftar moderasi. Kata terlarang memblokir kiriman otomatis."
        href={`/configuration/${invitation.id}/wishes`}
        cta="Buka daftar ucapan"
      >
        <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-black/[0.03] px-3 py-2">
            <dt className="text-muted text-[0.6rem] uppercase">Total ucapan</dt>
            <dd className="font-display text-lg">{wishes.length}</dd>
          </div>
          <div className="rounded-xl bg-black/[0.03] px-3 py-2">
            <dt className="text-muted text-[0.6rem] uppercase">Menunggu moderasi</dt>
            <dd className="font-display text-lg">
              {wishes.filter((wish) => !wish.isApproved).length}
            </dd>
          </div>
        </dl>
      </FeatureLinkCard>
    );
  }

  return null;
}

const SOON_BULLETS: Record<string, string[]> = {
  private: [
    'Undangan hanya terbuka lewat tautan bertanda tangan untuk tamu terdaftar.',
    'Kode akses tambahan tersedia di paket Luxury.',
    'Tamu di luar daftar tidak bisa membuka isi undangan.',
  ],
  versi: [
    'Satu undangan, isi berbeda per kelompok tamu.',
    'Atur acara, bahasa, atau section yang tampil untuk tiap kelompok.',
    'Kelompok saat ini: {count} grup di Daftar tamu.',
  ],
  'buku-tamu': [
    'Aplikasi usher dengan PIN untuk memindai QR tamu.',
    'Layar sapa dan catatan kehadiran hari H, bisa dipakai offline.',
    'Laporan kehadiran dan ekspor Excel setelah acara.',
  ],
  meja: [
    'Denah meja yang bisa disusun dengan drag & drop.',
    'Pilihan menu yang dipilih tamu saat konfirmasi kehadiran.',
    'Nomor meja tampil di tiket tamu.',
  ],
  camera: [
    'Tamu memotret momen lewat tautan tiket mereka.',
    'Batas 15 foto per tamu, tersimpan privat.',
    'Foto bisa diunduh pemilik undangan atau dihapus atas permintaan.',
  ],
};

function AttendanceSummary({ guests, attending }: { guests: GuestDTO[]; attending: GuestDTO[] }) {
  const pax = attending.reduce((total, guest) => total + (guest.rsvpPax ?? 1), 0);
  const notComing = guests.filter((guest) => guest.rsvpStatus === 'tidak').length;
  const maybe = guests.filter((guest) => guest.rsvpStatus === 'ragu').length;
  const pending = guests.filter((guest) => guest.rsvpStatus === 'pending').length;
  const answered = guests.length - pending;
  const percent = guests.length === 0 ? 0 : Math.round((answered / guests.length) * 100);

  return (
    <section className="space-y-3">
      <header>
        <h1 className="font-display text-2xl">Kehadiran</h1>
        <p className="text-muted text-sm">
          Ringkasan jawaban tamu yang sebenarnya — dihitung dari daftar tamu undangan ini.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="attendance-summary">
        {[
          { label: 'Hadir', value: attending.length, hint: `${pax} orang` },
          { label: 'Tidak hadir', value: notComing, hint: 'menolak halus' },
          { label: 'Masih ragu', value: maybe, hint: 'belum pasti' },
          { label: 'Belum jawab', value: pending, hint: 'menunggu' },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl bg-white p-3 shadow-sm">
            <p className="text-muted text-[0.6rem] tracking-[0.14em] uppercase">{item.label}</p>
            <p className="font-display text-xl leading-tight">{item.value}</p>
            <p className="text-muted text-[0.66rem]">{item.hint}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold">Tamu yang sudah menjawab</span>
          <span className="text-muted">
            {answered}/{guests.length} · {percent}%
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/[0.06]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#e11d48] to-[#fb7185]"
            style={{ width: `${percent}%` }}
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
      </div>

      {guests.length === 0 ? (
        <p className="text-muted rounded-2xl border border-dashed border-black/15 p-6 text-center text-sm">
          Belum ada tamu. Tambahkan tamu di{' '}
          <Link
            href="?menu=guests&form=daftar"
            className="inline-flex min-h-11 items-center text-[#be123c] underline underline-offset-4"
          >
            Daftar tamu
          </Link>
          .
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full min-w-[420px] text-left text-xs" data-testid="attendance-table">
            <thead className="text-muted text-[0.6rem] tracking-[0.12em] uppercase">
              <tr>
                <th className="px-3 py-2">Tamu</th>
                <th className="px-3 py-2">Jawaban</th>
                <th className="px-3 py-2">Orang</th>
              </tr>
            </thead>
            <tbody>
              {guests.slice(0, 50).map((guest) => (
                <tr key={guest.id} className="border-t border-black/5">
                  <td className="px-3 py-2">{guest.name}</td>
                  <td className="px-3 py-2">
                    {guest.rsvpStatus === 'hadir'
                      ? 'Hadir'
                      : guest.rsvpStatus === 'tidak'
                        ? 'Tidak hadir'
                        : guest.rsvpStatus === 'ragu'
                          ? 'Ragu'
                          : 'Belum jawab'}
                  </td>
                  <td className="px-3 py-2">{guest.rsvpPax ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-muted text-[0.68rem]">
        Butuh kirim ulang tautan? Buka{' '}
        <Link
          href="?menu=guests&form=daftar"
          className="inline-flex min-h-11 items-center text-[#be123c] underline underline-offset-4"
        >
          Daftar tamu
        </Link>{' '}
        lalu pakai tombol WhatsApp per tamu.
      </p>
    </section>
  );
}

function GiftSummary({
  invitation,
  giftEnabled,
  planLabel,
}: {
  invitation: InvitationDTO;
  giftEnabled: boolean;
  planLabel: string;
}) {
  const { banks, ewallets, address } = invitation.content.gift;

  if (!giftEnabled) {
    return (
      <FeatureSoon
        testId="guest-feature-hadiah-locked"
        title="Hadiah"
        description="Amplop digital belum termasuk paket Anda."
        bullets={[
          'Tampilkan rekening, e-wallet, dan QRIS tanpa perlu kirim pesan satu per satu.',
          'Tamu melihat tujuan tanda kasih di bagian Amplop Digital.',
        ]}
        requiredPlan="Premium"
        planLabel={planLabel}
      />
    );
  }

  return (
    <section className="space-y-3" data-testid="gift-summary">
      <header>
        <h1 className="font-display text-2xl">Hadiah</h1>
        <p className="text-muted text-sm">
          Tujuan tanda kasih yang tampil di undangan. Isinya bisa diubah di editor konten.
        </p>
      </header>

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="text-xs font-semibold">Rekening bank</h2>
          {banks.length === 0 ? (
            <p className="text-muted mt-1 text-xs">Belum ada rekening.</p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-xs">
              {banks.map((bank) => (
                <li
                  key={`${bank.bank}-${bank.number}`}
                  className="rounded-xl bg-black/[0.03] px-3 py-2"
                >
                  <span className="font-semibold">{bank.bank}</span> · {bank.number}
                  <span className="text-muted block">{bank.holder}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="text-xs font-semibold">E-wallet</h2>
          {ewallets.length === 0 ? (
            <p className="text-muted mt-1 text-xs">Belum ada e-wallet.</p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-xs">
              {ewallets.map((wallet) => (
                <li
                  key={`${wallet.name}-${wallet.number}`}
                  className="rounded-xl bg-black/[0.03] px-3 py-2"
                >
                  <span className="font-semibold">{wallet.name}</span> · {wallet.number}
                  <span className="text-muted block">{wallet.holder}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-xs font-semibold">Kirim hadiah fisik</h2>
        <p className="mt-1 text-xs">{address || 'Alamat belum diisi.'}</p>
      </div>

      <Link
        href={`/configuration/${invitation.id}/content`}
        className="inline-flex rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-xs font-semibold text-white"
      >
        Ubah tujuan hadiah
      </Link>
      <p className="text-muted text-[0.68rem]">
        Daftar kiriman tamu dan total nominal belum dicatat sistem pembayaran mana pun, jadi tidak
        ditampilkan di sini agar tidak menampilkan angka yang tidak bisa dipertanggungjawabkan.
      </p>
    </section>
  );
}
