'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { DraftStatusBar } from '@/components/editor/DraftStatusBar';
import { QuickEditCard } from '@/components/editor/QuickEditCard';
import { MobilePreview } from '@/components/preview/MobilePreview';
import { PreviewPanel } from '@/components/preview/PreviewPanel';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { activationInfoAction } from '@/features/invitations/dashboard-actions';
import { useMediaQuery } from '@/lib/hooks/use-media-query';
import type { InvitationStats } from '@/features/invitations/load';
import type { PreparationProgress, StatusBanner } from '@/lib/invitations/draft';
import type { InvitationDTO } from '@/types/dto';

export interface DashboardHomeProps {
  invitation: InvitationDTO;
  stats: InvitationStats;
  banner: StatusBanner;
  progress: PreparationProgress;
  publicUrl: string;
  planLabel: string;
}

export function DashboardHome({
  invitation,
  stats,
  banner,
  progress,
  publicUrl,
  planLabel,
}: DashboardHomeProps) {
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // Panel pratinjau desktop hanya di-mount di layar lebar (di HP tidak perlu
  // iframe tersembunyi, dan tombol pratinjau layar penuh yang dipakai).
  const isDesktop = useMediaQuery('(min-width: 1280px)');

  const copyLink = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setNotice('Tidak bisa menyalin otomatis. Salin manual: ' + publicUrl);
    }
  };

  const share = async (): Promise<void> => {
    const data = {
      title: 'Undangan pernikahan',
      text: 'Kami mengundang Anda ke pernikahan kami.',
      url: publicUrl,
    };
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(data);
        return;
      } catch {
        // pengguna membatalkan share → jatuh ke salin link
      }
    }
    await copyLink();
    setNotice('Link undangan disalin. Tempel di WhatsApp/Instagram.');
  };

  const activate = (): void => {
    startTransition(async () => {
      const result = await activationInfoAction(invitation.id);
      setNotice(result.message);
    });
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl leading-tight">
              {invitation.content.couple.bride.name || 'Mempelai'} &amp;{' '}
              {invitation.content.couple.groom.name || 'Mempelai'}
            </h1>
            <p className="text-muted text-sm">
              /{invitation.slug} · Paket {planLabel}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <DraftStatusBar />
            {isDesktop ? null : <MobilePreview invitationId={invitation.id} />}
          </div>
        </div>

        <section
          data-testid="welcome-card"
          className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#e11d48] via-[#ee3a68] to-[#fb7185] p-5 text-white shadow-[0_24px_60px_-30px_rgba(225,29,72,0.7)]"
        >
          <div className="pointer-events-none absolute -top-14 -right-10 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
          <p className="text-[0.6rem] tracking-[0.24em] uppercase opacity-80">Selamat datang</p>
          <h2 className="font-display mt-1 text-xl leading-tight">
            Undangan {invitation.content.couple.bride.name || 'Mempelai'} &amp;{' '}
            {invitation.content.couple.groom.name || 'Mempelai'}
          </h2>
          <p className="mt-1 max-w-md text-xs leading-relaxed opacity-90">
            Bagikan link di bawah ke tamu. Setiap tamu bisa diberi kode personal agar namanya tampil
            di cover.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <code
              data-testid="invitation-url"
              className="max-w-full truncate rounded-xl bg-black/20 px-3 py-2 text-[0.7rem]"
            >
              {publicUrl}
            </code>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void copyLink()}
              data-testid="copy-link"
            >
              {copied ? 'Tersalin ✓' : 'Salin'}
            </Button>
            <a
              href={`/${invitation.slug}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-2xl bg-white/15 px-3 py-2 text-xs font-semibold"
            >
              Buka
            </a>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" onClick={() => void share()} data-testid="share-invitation">
              Bagikan undangan
            </Button>
            <Link
              href={`/configuration/${invitation.id}/appearance`}
              className="rounded-2xl bg-white/15 px-3 py-2 text-xs font-semibold"
            >
              Ganti desain
            </Link>
            <Link
              href={`/configuration/${invitation.id}/content`}
              data-testid="edit-content"
              className="rounded-2xl bg-white/15 px-3 py-2 text-xs font-semibold"
            >
              Edit konten
            </Link>
          </div>
        </section>

        <Card
          data-testid="status-banner"
          className={
            banner.kind === 'active'
              ? 'flex flex-wrap items-center justify-between gap-3 border-emerald-200 bg-emerald-50'
              : 'flex flex-wrap items-center justify-between gap-3 border-amber-200 bg-amber-50'
          }
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Badge tone={banner.kind === 'active' ? 'primary' : 'neutral'}>
                {banner.kind === 'active' ? 'Aktif' : 'Trial'}
              </Badge>
              <p className="text-sm font-semibold">{banner.title}</p>
            </div>
            <p className="text-muted mt-1 text-xs">{banner.description}</p>
          </div>
          {banner.actionLabel ? (
            <Button size="sm" onClick={activate} disabled={pending}>
              {pending ? 'Memproses…' : banner.actionLabel}
            </Button>
          ) : null}
        </Card>

        {progress.done < progress.total ? (
          <Card
            data-testid="wizard-cta"
            className="flex flex-wrap items-center justify-between gap-3 border-[#e11d48]/20 bg-[#e11d48]/5"
          >
            <div>
              <p className="text-sm font-semibold">
                Lanjutkan persiapan ({progress.done}/{progress.total})
              </p>
              <p className="text-muted text-xs">
                Lengkapi mempelai, acara, dan foto lewat wizard 3 langkah.
              </p>
            </div>
            <Link
              href={`/configuration/${invitation.id}/wizard`}
              data-testid="open-wizard"
              className="rounded-2xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 py-2 text-xs font-semibold text-white"
            >
              Mulai wizard
            </Link>
          </Card>
        ) : null}

        {notice ? (
          <p
            role="status"
            data-testid="dashboard-notice"
            className="rounded-2xl border border-black/10 bg-white px-4 py-2 text-xs"
          >
            {notice}
          </p>
        ) : null}

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              Persiapan undangan {progress.done}/{progress.total}
            </h2>
            <span className="text-muted text-xs">{progress.percent}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-black/[0.06]">
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={progress.total}
              aria-valuenow={progress.done}
              className="h-full rounded-full bg-gradient-to-r from-[#e11d48] to-[#fb7185] transition-[width] duration-500"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          <ul className="space-y-2">
            {progress.steps.map((step) => (
              <li key={step.key} className="flex items-start gap-2 text-xs">
                <span
                  aria-hidden="true"
                  className={
                    step.done
                      ? 'mt-0.5 grid h-4 w-4 place-items-center rounded-full bg-emerald-500 text-[0.55rem] text-white'
                      : 'mt-0.5 grid h-4 w-4 place-items-center rounded-full border border-black/15 text-[0.55rem] text-transparent'
                  }
                >
                  ✓
                </span>
                <span>
                  <span className="font-medium">{step.label}</span>
                  <span className="text-muted"> — {step.hint}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <QuickEditCard />

        <div className="grid grid-cols-2 gap-3" data-testid="stat-cards">
          <StatCard
            label="Konfirmasi hadir"
            value={stats.attendingGuests}
            hint={`${stats.attendingPax} orang · ${stats.pendingGuests} belum jawab`}
            href={`/configuration/${invitation.id}/guests`}
          />
          <StatCard
            label="Doa & ucapan"
            value={stats.wishes}
            hint={
              stats.pendingWishes > 0 ? `${stats.pendingWishes} menunggu moderasi` : 'Semua tampil'
            }
            href={`/configuration/${invitation.id}/wishes`}
          />
          <StatCard
            label="Buku tamu"
            value={stats.guests}
            hint={stats.guests === 0 ? 'Belum ada tamu' : 'Tamu diundang'}
            href={`/configuration/${invitation.id}/guests`}
          />
          <StatCard
            label="Hadiah"
            value={stats.giftEnabled ? stats.gifts : 0}
            hint={stats.giftEnabled ? 'Rekening & e-wallet' : 'Terkunci di paket ini'}
            href={`/configuration/${invitation.id}/extras`}
          />
        </div>

        <Card className="space-y-2" data-testid="version-card">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Versi undangan</h2>
            <Badge tone={stats.versions > 0 ? 'primary' : 'muted'}>{stats.versions} grup</Badge>
          </div>
          <p className="text-muted text-xs leading-relaxed">
            Buat isi undangan berbeda untuk kelompok tamu (mis. keluarga, rekan kerja) — acara,
            galeri, atau cover khusus. Fitur ini tersedia di paket Luxury.
          </p>
          <Link
            href={`/configuration/${invitation.id}/guests`}
            className="text-primary text-xs font-semibold underline underline-offset-4"
          >
            Kelola grup tamu
          </Link>
        </Card>
      </div>

      {isDesktop ? (
        <aside>
          <div className="sticky top-6">
            <PreviewPanel invitationId={invitation.id} />
          </div>
        </aside>
      ) : null}
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: number;
  hint: string;
  href: string;
}) {
  return (
    <Link href={href} className="block">
      <Card className="h-full space-y-1 transition-shadow hover:shadow-md">
        <p className="text-muted text-[0.65rem] tracking-[0.14em] uppercase">{label}</p>
        <p className="font-display text-2xl leading-tight">{value}</p>
        <p className="text-muted text-[0.7rem]">{hint}</p>
      </Card>
    </Link>
  );
}
