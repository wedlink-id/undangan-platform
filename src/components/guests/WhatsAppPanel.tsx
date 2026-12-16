'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { setGuestWaStatusAction } from '@/features/guests/manage-actions';
import { buildWaLink, renderWaTemplate, WA_VARIABLES, waTemplateVars } from '@/lib/guests/whatsapp';
import {
  WA_STATUS_FILTERS,
  WA_STATUS_LABEL,
  buildWaQueue,
  filterByWaStatus,
  queuePosition,
  waQueueStats,
  type WaStatusFilter,
} from '@/lib/guests/queue';
import { displayPhone } from '@/lib/guests/phone';
import type { GuestDTO, InvitationDTO } from '@/types/dto';

/**
 * Panel WhatsApp: editor template + antrean kirim satu per satu tanpa gateway.
 * Status kirim disimpan di server (tabel guests) supaya tidak ada kiriman ganda.
 */
export function WhatsAppPanel({
  invitation,
  guests,
  publicBaseUrl,
  template,
  onTemplateChange,
  selectedIds,
  onChanged,
  onQueueSelected,
}: {
  invitation: InvitationDTO;
  guests: GuestDTO[];
  publicBaseUrl: string;
  template: string;
  onTemplateChange: (next: string) => void;
  /** Tamu yang dipilih dari Daftar Tamu (null = semua tamu). */
  selectedIds?: string[] | null;
  onChanged?: () => void;
  /** Mengganti pilihan antrean (dipakai tombol pengingat RSVP). */
  onQueueSelected?: (ids: string[]) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<WaStatusFilter>('semua');

  const selectedKey = selectedIds ? selectedIds.join(',') : '';

  // Mulai antrean otomatis saat pengguna memilih tamu lalu menekan
  // "Antrean WA" di Daftar Tamu.
  useEffect(() => {
    if (!selectedKey) return;
    setExcluded(new Set());
    setStarted(true);
  }, [selectedKey]);

  const vars = (guest: GuestDTO): Record<string, string> =>
    waTemplateVars(invitation, guest, publicBaseUrl);

  const queue = useMemo(
    () => buildWaQueue(guests, { ids: selectedIds ?? null, excludeIds: excluded }),
    // excluded sengaja dibaca dari state; guests/selectedIds menjadi sumber data.
    [guests, selectedIds, excluded],
  );
  const current = queue[0] ?? null;
  const stats = useMemo(() => waQueueStats(guests), [guests]);
  const withPhone = guests.filter((guest) => guest.phone);
  // Pengingat RSVP: tamu bernomor yang belum menjawab (tanpa kirim otomatis).
  const pendingRsvp = guests.filter(
    (guest) => guest.phone && guest.rsvpStatus === 'pending' && guest.waStatus !== 'terkirim',
  );
  const filtered = filterByWaStatus(withPhone, filter);
  const previewGuest = withPhone[0] ?? guests[0] ?? null;
  const message = current ? renderWaTemplate(template, vars(current)) : '';
  const link = current ? buildWaLink(current.phone, message) : null;

  const mark = (guest: GuestDTO | null, status: 'belum' | 'terkirim' | 'tidak_terkirim'): void => {
    if (!guest) return;
    const guestId = guest.id;
    const guestName = guest.name;
    startTransition(async () => {
      const result = await setGuestWaStatusAction({
        invitationId: invitation.id,
        guestIds: [guestId],
        status,
      });
      setNotice(result.message ?? null);
      // Optimistis: keluarkan dari antrean sesi ini, apa pun hasil server.
      setExcluded((prev) => new Set(prev).add(guestId));
      if (status === 'terkirim' && result.status !== 'success') {
        setNotice(`${guestName}: ${result.message ?? 'gagal ditandai.'}`);
      }
      onChanged?.();
      router.refresh();
    });
  };

  const openWhatsApp = (): void => {
    if (!current) return;
    if (!link) {
      setNotice('Nomor WhatsApp tamu ini tidak valid.');
      return;
    }
    window.open(link, '_blank', 'noopener,noreferrer');
    mark(current, 'terkirim');
  };

  const skip = (): void => {
    if (!current) return;
    setExcluded((prev) => new Set(prev).add(current.id));
  };

  const startQueue = (): void => {
    setExcluded(new Set());
    setStarted(true);
    setNotice(null);
  };

  return (
    <div className="space-y-3">
      <Card className="space-y-3" data-testid="wa-panel">
        <div>
          <h2 className="text-sm font-semibold">Template pesan WhatsApp</h2>
          <p className="text-muted text-xs">
            Gunakan variabel {WA_VARIABLES.join(', ')}. Nomor 08xx otomatis menjadi 628xx.
          </p>
        </div>

        <textarea
          value={template}
          onChange={(event) => onTemplateChange(event.target.value)}
          rows={9}
          aria-label="Template WhatsApp"
          data-testid="wa-template"
          className="w-full rounded-xl border border-black/10 bg-white p-3 font-mono text-[0.7rem] leading-relaxed"
        />

        <div className="flex flex-wrap gap-1">
          {WA_VARIABLES.map((variable) => (
            <button
              key={variable}
              type="button"
              onClick={() => onTemplateChange(`${template}${variable}`)}
              className="rounded-lg bg-black/[0.05] px-2 py-1 font-mono text-[0.65rem]"
            >
              {variable}
            </button>
          ))}
        </div>

        {previewGuest ? (
          <div>
            <p className="text-xs font-semibold">Pratinjau untuk {previewGuest.name}</p>
            <pre
              data-testid="wa-preview"
              className="text-muted mt-1 max-h-40 overflow-auto rounded-xl bg-black/[0.03] p-2 text-[0.68rem] whitespace-pre-wrap"
            >
              {renderWaTemplate(template, vars(previewGuest))}
            </pre>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 text-[0.7rem]">
          <span data-testid="wa-stats" className="text-muted">
            {stats.terkirim} terkirim · {stats.belum} belum · {stats.tidakTerkirim} tidak terkirim
            {stats.tanpaNomor > 0 ? ` · ${stats.tanpaNomor} tanpa nomor` : ''}
          </span>
          {pendingRsvp.length > 0 && onQueueSelected ? (
            <button
              type="button"
              onClick={() => {
                onQueueSelected(pendingRsvp.map((guest) => guest.id));
                setStarted(true);
                setNotice(
                  `${pendingRsvp.length} tamu belum merespons masuk antrean pengingat RSVP.`,
                );
              }}
              data-testid="wa-rsvp-reminders"
              className="inline-flex min-h-11 items-center rounded-lg border border-emerald-600 px-3 font-semibold text-emerald-700"
            >
              Antrekan pengingat RSVP ({pendingRsvp.length})
            </button>
          ) : null}
          {!started ? (
            <button
              type="button"
              onClick={startQueue}
              data-testid="wa-start-queue"
              disabled={buildWaQueue(guests, { ids: selectedIds ?? null }).length === 0}
              className="inline-flex min-h-11 items-center rounded-lg bg-emerald-600 px-3 font-semibold text-white disabled:opacity-40"
            >
              Mulai antrean ({buildWaQueue(guests, { ids: selectedIds ?? null }).length})
            </button>
          ) : null}
        </div>
      </Card>

      {started ? (
        <Card className="space-y-2" data-testid="wa-queue">
          {current ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold" data-testid="wa-queue-count">
                  {queuePosition(0, queue.length)}
                </p>
                <button
                  type="button"
                  onClick={() => setStarted(false)}
                  className="inline-flex min-h-11 items-center rounded-lg border border-black/10 bg-white px-3 text-[0.65rem]"
                >
                  Selesai
                </button>
              </div>

              <p className="text-sm font-medium" data-testid="wa-queue-name">
                {current.name}
              </p>
              <p className="text-muted text-[0.7rem]">
                {displayPhone(current.phone)}
                {current.waStatus === 'tidak_terkirim' ? ' · sebelumnya tidak terkirim' : ''}
              </p>

              <pre
                data-testid="wa-queue-message"
                className="text-muted max-h-40 overflow-auto rounded-xl bg-black/[0.03] p-2 text-[0.68rem] whitespace-pre-wrap"
              >
                {message}
              </pre>

              <div className="flex flex-wrap gap-2 text-[0.7rem]">
                <button
                  type="button"
                  onClick={openWhatsApp}
                  disabled={pending || !link}
                  data-testid="wa-send"
                  className="inline-flex min-h-11 items-center rounded-lg bg-emerald-600 px-3 font-semibold text-white disabled:opacity-40"
                >
                  Buka WhatsApp &amp; tandai terkirim
                </button>
                <button
                  type="button"
                  onClick={skip}
                  disabled={pending}
                  data-testid="wa-next"
                  className="inline-flex min-h-11 items-center rounded-lg border border-black/10 bg-white px-3"
                >
                  Berikutnya (lewati)
                </button>
                <button
                  type="button"
                  onClick={() => mark(current, 'tidak_terkirim')}
                  disabled={pending}
                  data-testid="wa-mark-unsent"
                  className="inline-flex min-h-11 items-center rounded-lg border border-black/10 bg-white px-3"
                >
                  Tandai tidak terkirim
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-2" data-testid="wa-queue-done">
              <p className="text-sm font-semibold">Antrean selesai</p>
              <p className="text-muted text-[0.7rem]">
                {stats.terkirim} tamu sudah ditandai terkirim. Tamu yang dilewati tetap berstatus
                belum dan bisa dimasukkan lagi kapan saja.
              </p>
              <div className="flex flex-wrap gap-2 text-[0.7rem]">
                <button
                  type="button"
                  onClick={startQueue}
                  data-testid="wa-restart-queue"
                  className="inline-flex min-h-11 items-center rounded-lg border border-black/10 bg-white px-3"
                >
                  Mulai ulang
                </button>
                <button
                  type="button"
                  onClick={() => setStarted(false)}
                  className="inline-flex min-h-11 items-center rounded-lg bg-black/[0.05] px-3"
                >
                  Tutup antrean
                </button>
              </div>
            </div>
          )}
        </Card>
      ) : null}

      {notice ? (
        <p
          role="status"
          data-testid="wa-notice"
          className="rounded-xl bg-black/[0.04] px-3 py-2 text-xs"
        >
          {notice}
        </p>
      ) : null}

      <Card className="space-y-2" data-testid="wa-status-list">
        <p className="text-xs font-semibold">
          Status kirim per tamu ({withPhone.length} punya nomor)
        </p>

        <div className="flex flex-wrap gap-1" role="group" aria-label="Saring status kirim">
          {WA_STATUS_FILTERS.map((item) => {
            const count = filterByWaStatus(withPhone, item.key).length;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                aria-pressed={filter === item.key}
                data-testid={`wa-filter-${item.key}`}
                className={
                  'min-h-9 rounded-full px-2.5 text-[0.65rem] font-medium ' +
                  (filter === item.key ? 'bg-[#e11d48] text-white' : 'text-ink/70 bg-black/[0.05]')
                }
              >
                {item.label} ({count})
              </button>
            );
          })}
        </div>

        <ul className="max-h-72 space-y-1 overflow-auto" data-testid="wa-status-rows">
          {filtered.slice(0, 100).map((guest) => (
            <li
              key={guest.id}
              data-testid="wa-status-row"
              className="flex items-center justify-between gap-2 rounded-lg border border-black/5 bg-white/70 px-2 py-1 text-[0.7rem]"
            >
              <span className="min-w-0 truncate">
                {guest.name} · {displayPhone(guest.phone)}
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <span
                  className={
                    guest.waStatus === 'terkirim'
                      ? 'rounded-full bg-emerald-100 px-1.5 py-0.5 text-[0.6rem] text-emerald-700'
                      : guest.waStatus === 'tidak_terkirim'
                        ? 'rounded-full bg-red-100 px-1.5 py-0.5 text-[0.6rem] text-red-700'
                        : 'text-muted text-[0.6rem]'
                  }
                >
                  {WA_STATUS_LABEL[guest.waStatus]}
                </span>
                {guest.waStatus === 'terkirim' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => mark(guest, 'belum')}
                      disabled={pending}
                      data-testid="wa-unsend-row"
                      className="inline-flex min-h-11 items-center rounded-lg border border-black/10 bg-white px-2 text-[0.6rem]"
                    >
                      Tandai belum terkirim
                    </button>
                    <button
                      type="button"
                      onClick={() => mark(guest, 'tidak_terkirim')}
                      disabled={pending}
                      data-testid="wa-failed-row"
                      className="inline-flex min-h-11 items-center rounded-lg border border-black/10 bg-white px-2 text-[0.6rem]"
                    >
                      Nomor salah
                    </button>
                  </>
                ) : null}
                {guest.waStatus === 'tidak_terkirim' ? (
                  <button
                    type="button"
                    onClick={() => mark(guest, 'belum')}
                    disabled={pending}
                    data-testid="wa-unsend-row"
                    className="inline-flex min-h-11 items-center rounded-lg border border-black/10 bg-white px-2 text-[0.6rem]"
                  >
                    Tandai belum terkirim
                  </button>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
        {withPhone.length === 0 ? (
          <p className="text-muted text-[0.7rem]">
            Tambahkan nomor WhatsApp pada tamu untuk mengirim.
          </p>
        ) : null}
        {withPhone.length > 0 && filtered.length === 0 ? (
          <p className="text-muted text-[0.7rem]" data-testid="wa-filter-empty">
            Belum ada tamu pada filter ini.
          </p>
        ) : null}
      </Card>
    </div>
  );
}
