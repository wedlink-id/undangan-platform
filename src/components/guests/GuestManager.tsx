'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  bulkGuestAction,
  deleteGuestAction,
  regenerateCodesAction,
} from '@/features/guests/manage-actions';
import { guestQuotaLabel } from '@/lib/plans/quota-label';
import { GuestFormDialog } from '@/components/guests/GuestFormDialog';
import { ImportGuests } from '@/components/guests/ImportGuests';
import { GroupsPanel } from '@/components/guests/GroupsPanel';
import { WhatsAppPanel } from '@/components/guests/WhatsAppPanel';
import {
  STATUS_LABEL,
  filterGuests,
  guestStats,
  guestStatus,
  sortGuests,
  visibleSlice,
  type GuestStatusFilter,
  type SortKey,
} from '@/lib/guests/table';
import { displayPhone } from '@/lib/guests/phone';
import {
  DEFAULT_WA_TEMPLATE,
  buildWaLink,
  guestLink,
  renderWaTemplate,
  waTemplateVars,
} from '@/lib/guests/whatsapp';
import { WA_STATUS_LABEL, buildWaQueue } from '@/lib/guests/queue';
import { cn } from '@/lib/utils';
import type { GuestDTO, GuestGroupDTO, InvitationDTO, PlanRecord } from '@/types/dto';

const ROW_HEIGHT = 64;
const VIEWPORT = 512;
const PAGE_SIZE = 25;

type Tab = 'daftar' | 'grup' | 'whatsapp' | 'impor';

const TABS: Array<{ key: Tab; label: string }> = [
  { key: 'daftar', label: 'Daftar Tamu' },
  { key: 'grup', label: 'Grup & Versi' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'impor', label: 'Impor' },
];

export function GuestManager({
  invitation,
  plan,
  initialGuests,
  initialGroups,
  publicBaseUrl,
}: {
  invitation: InvitationDTO;
  plan: PlanRecord;
  initialGuests: GuestDTO[];
  initialGroups: GuestGroupDTO[];
  publicBaseUrl: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('daftar');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<GuestStatusFilter>('semua');
  const [groupId, setGroupId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [scrollTop, setScrollTop] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [waQueueIds, setWaQueueIds] = useState<string[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<GuestDTO | null>(null);
  const [adding, setAdding] = useState(false);
  const [pending, startTransition] = useTransition();
  const templateRef = useRef<string>(DEFAULT_WA_TEMPLATE);
  const [template, setTemplate] = useState(DEFAULT_WA_TEMPLATE);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(`ud:wa-template:${invitation.id}`);
      if (stored) setTemplate(stored);
    } catch {
      // localStorage bisa diblokir; pakai template default.
    }
  }, [invitation.id]);

  const groupName = useMemo(() => {
    const map = new Map(initialGroups.map((group) => [group.id, group.name]));
    return (id: string | null): string => (id ? (map.get(id) ?? '—') : '—');
  }, [initialGroups]);

  const filtered = useMemo(() => {
    const base = filterGuests(initialGuests, { search, status, groupId });
    return sortGuests(base, sortKey, sortDir);
  }, [initialGuests, search, status, groupId, sortKey, sortDir]);

  const stats = useMemo(() => guestStats(initialGuests), [initialGuests]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const start = Math.floor(scrollTop / ROW_HEIGHT);
  const visible = visibleSlice(pageItems, start, Math.ceil(VIEWPORT / ROW_HEIGHT) + 4);

  const toggleAll = (): void => {
    const allSelected = pageItems.every((guest) => selected.has(guest.id));
    const next = new Set(selected);
    for (const guest of pageItems) {
      if (allSelected) next.delete(guest.id);
      else next.add(guest.id);
    }
    setSelected(next);
  };

  const runBulk = (action: 'delete' | 'group', targetGroup?: string | null): void => {
    if (selected.size === 0) return;
    startTransition(async () => {
      const result = await bulkGuestAction({
        invitationId: invitation.id,
        ids: [...selected],
        action,
        groupId: targetGroup ?? null,
      });
      setNotice(result.message ?? null);
      if (result.status === 'success') {
        setSelected(new Set());
        router.refresh();
      }
    });
  };

  const exportCsv = (): void => {
    const header = ['Nama', 'Sapaan', 'Telepon', 'Grup', 'Status', 'Jumlah hadir', 'Kode', 'Link'];
    const rows = filtered.map((guest) => [
      guest.name,
      guest.salutation,
      displayPhone(guest.phone),
      groupName(guest.groupId),
      STATUS_LABEL[guestStatus(guest)],
      String(guest.rsvpPax ?? ''),
      guest.code,
      guestLink(publicBaseUrl, invitation.slug, guest.code),
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `tamu-${invitation.slug}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const waFor = (guest: GuestDTO): string | null => {
    const message = renderWaTemplate(template, waTemplateVars(invitation, guest, publicBaseUrl));
    return buildWaLink(guest.phone, message);
  };

  /** Tamu terpilih yang masih bisa dikirimi WA (punya nomor & belum terkirim). */
  const waQueueSelection = (): GuestDTO[] =>
    buildWaQueue(
      filtered.filter((guest) => selected.has(guest.id)),
      {},
    );

  const copyLink = async (guest: GuestDTO): Promise<void> => {
    const link = guestLink(publicBaseUrl, invitation.slug, guest.code);
    try {
      await navigator.clipboard.writeText(link);
      setNotice(`Link ${guest.name} disalin.`);
    } catch {
      setNotice(link);
    }
  };

  return (
    <div className="space-y-4" data-testid="guest-manager">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl">Tamu</h1>
          <p className="text-muted text-sm" data-testid="guest-stats">
            {stats.total} tamu · {stats.opened} dibuka · {stats.attendingPax} hadir ·{' '}
            {stats.pendingRsvp} belum RSVP · kuota paket {guestQuotaLabel(plan.guestLimit)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setAdding(true)}
            data-testid="add-guest"
            className="inline-flex min-h-11 items-center rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 text-xs font-semibold text-white"
          >
            + Tambah tamu
          </button>
          <button
            type="button"
            onClick={() => setTab('impor')}
            className="inline-flex min-h-11 items-center rounded-xl border border-black/10 bg-white px-3 text-xs font-semibold"
          >
            Impor CSV/XLSX
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1" role="tablist" aria-label="Menu tamu">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            data-testid={`guest-tab-${item.key}`}
            onClick={() => setTab(item.key)}
            className={cn(
              'inline-flex min-h-11 items-center rounded-xl px-3 text-xs font-medium',
              tab === item.key
                ? 'bg-gradient-to-r from-[#e11d48] to-[#fb7185] text-white'
                : 'text-ink/75 bg-white/70',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {notice ? (
        <p
          role="status"
          data-testid="guest-notice"
          className="rounded-xl bg-black/[0.04] px-3 py-2 text-xs"
        >
          {notice}
        </p>
      ) : null}

      {tab === 'daftar' ? (
        <div className="bg-surface rounded-card space-y-3 border border-black/5 p-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
                setScrollTop(0);
              }}
              placeholder="Cari nama, kode, atau nomor…"
              aria-label="Cari tamu"
              data-testid="guest-search"
              className="min-h-11 flex-1 rounded-xl border border-black/10 bg-white px-3 text-xs"
            />
            <select
              aria-label="Filter status"
              data-testid="guest-filter-status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as GuestStatusFilter);
                setPage(1);
              }}
              className="min-h-11 rounded-xl border border-black/10 bg-white px-2 text-xs"
            >
              {(Object.keys(STATUS_LABEL) as GuestStatusFilter[]).map((key) => (
                <option key={key} value={key}>
                  {STATUS_LABEL[key]}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter grup"
              value={groupId ?? ''}
              onChange={(event) => {
                setGroupId(event.target.value || null);
                setPage(1);
              }}
              className="min-h-11 rounded-xl border border-black/10 bg-white px-2 text-xs"
            >
              <option value="">Semua grup</option>
              {initialGroups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Urutkan"
              value={`${sortKey}:${sortDir}`}
              onChange={(event) => {
                const [key, dir] = event.target.value.split(':');
                setSortKey((key ?? 'name') as SortKey);
                setSortDir(dir === 'desc' ? 'desc' : 'asc');
              }}
              className="min-h-11 rounded-xl border border-black/10 bg-white px-2 text-xs"
            >
              <option value="name:asc">Nama A–Z</option>
              <option value="name:desc">Nama Z–A</option>
              <option value="status:asc">Status</option>
              <option value="pax:desc">Jumlah hadir</option>
              <option value="code:asc">Kode</option>
            </select>
            <button
              type="button"
              onClick={exportCsv}
              data-testid="export-csv"
              className="inline-flex min-h-11 items-center rounded-xl border border-black/10 bg-white px-3 text-xs font-semibold"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={() =>
                startTransition(async () => {
                  const result = await regenerateCodesAction({ invitationId: invitation.id });
                  setNotice(result.message ?? null);
                  router.refresh();
                })
              }
              disabled={pending}
              className="inline-flex min-h-11 items-center rounded-xl border border-black/10 bg-white px-3 text-xs"
            >
              Buat ulang kode
            </button>
          </div>

          {selected.size > 0 ? (
            <div
              className="flex flex-wrap items-center gap-2 rounded-xl bg-[#e11d48]/5 px-3 py-2 text-xs"
              data-testid="bulk-actions"
            >
              <span className="font-semibold">{selected.size} dipilih</span>
              <button
                type="button"
                onClick={() => runBulk('delete')}
                disabled={pending}
                className="inline-flex min-h-11 items-center rounded-lg bg-red-600 px-3 text-white"
              >
                Hapus
              </button>
              <select
                aria-label="Pindahkan ke grup"
                value=""
                onChange={(event) => {
                  if (event.target.value) runBulk('group', event.target.value);
                }}
                className="inline-flex min-h-11 items-center rounded-lg border border-black/10 bg-white px-3"
              >
                <option value="">Pindahkan ke grup…</option>
                {initialGroups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const links = filtered
                    .filter((guest) => selected.has(guest.id))
                    .map(
                      (guest) =>
                        `${guest.name}: ${guestLink(publicBaseUrl, invitation.slug, guest.code)}`,
                    )
                    .join('\n');
                  void navigator.clipboard.writeText(links).then(() => setNotice('Link disalin.'));
                }}
                className="inline-flex min-h-11 items-center rounded-lg border border-black/10 bg-white px-3"
              >
                Salin link
              </button>
              <button
                type="button"
                onClick={() => {
                  const queue = waQueueSelection();
                  if (queue.length === 0) {
                    setNotice('Tamu terpilih belum punya nomor atau sudah ditandai terkirim.');
                    return;
                  }
                  setWaQueueIds(queue.map((guest) => guest.id));
                  setTab('whatsapp');
                  setNotice(`${queue.length} tamu masuk antrean WhatsApp.`);
                }}
                data-testid="wa-queue-selected"
                className="inline-flex min-h-11 items-center rounded-lg bg-emerald-600 px-3 text-white"
              >
                Antrean WA ({waQueueSelection().length})
              </button>
            </div>
          ) : null}

          <div className="overflow-x-auto rounded-xl border border-black/5">
            <div className="grid min-w-[600px] grid-cols-[44px_minmax(120px,1fr)_86px_84px_196px] items-center gap-2 bg-black/[0.03] px-2 py-1.5 text-[0.65rem] font-semibold">
              <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center">
                <input
                  type="checkbox"
                  aria-label="Pilih semua di halaman ini"
                  checked={
                    pageItems.length > 0 && pageItems.every((guest) => selected.has(guest.id))
                  }
                  onChange={toggleAll}
                  className="accent-primary h-4 w-4"
                />
              </label>
              <span>Nama</span>
              <span>Status</span>
              <span>Grup</span>
              <span className="text-right">Aksi</span>
            </div>

            <div
              onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
              style={{ height: VIEWPORT }}
              className="min-w-[600px] overflow-y-auto"
              data-testid="guest-scroll"
            >
              <div style={{ height: pageItems.length * ROW_HEIGHT, position: 'relative' }}>
                <div style={{ transform: `translateY(${start * ROW_HEIGHT}px)` }}>
                  {visible.map((guest) => {
                    const wa = waFor(guest);
                    return (
                      <div
                        key={guest.id}
                        style={{ height: ROW_HEIGHT }}
                        data-testid="guest-row"
                        className="grid grid-cols-[44px_minmax(120px,1fr)_86px_84px_196px] items-center gap-2 border-b border-black/5 px-2 text-xs"
                      >
                        <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center">
                          <input
                            type="checkbox"
                            aria-label={`Pilih ${guest.name}`}
                            checked={selected.has(guest.id)}
                            onChange={(event) => {
                              const next = new Set(selected);
                              if (event.target.checked) next.add(guest.id);
                              else next.delete(guest.id);
                              setSelected(next);
                            }}
                            className="accent-primary h-4 w-4"
                          />
                        </label>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{guest.name}</p>
                          <p className="text-muted truncate text-[0.65rem]">
                            {guest.code}
                            {guest.phone ? ` · ${displayPhone(guest.phone)}` : ''}
                            {guest.waStatus !== 'belum' ? (
                              <span
                                data-testid="guest-wa-status"
                                className={
                                  guest.waStatus === 'terkirim'
                                    ? 'ml-1 text-emerald-700'
                                    : 'ml-1 text-red-600'
                                }
                              >
                                · WA {WA_STATUS_LABEL[guest.waStatus].toLowerCase()}
                              </span>
                            ) : null}
                          </p>
                        </div>
                        <span
                          className={cn(
                            'rounded-full px-1.5 py-0.5 text-center text-[0.6rem]',
                            guest.rsvpStatus === 'hadir'
                              ? 'bg-emerald-100 text-emerald-700'
                              : guest.rsvpStatus === 'tidak'
                                ? 'bg-red-100 text-red-700'
                                : 'text-ink/70 bg-black/[0.05]',
                          )}
                        >
                          {STATUS_LABEL[guestStatus(guest)]}
                        </span>
                        <span className="text-muted truncate text-[0.65rem]">
                          {groupName(guest.groupId)}
                        </span>
                        <span className="flex justify-end gap-1 text-[0.65rem]">
                          <button
                            type="button"
                            onClick={() => void copyLink(guest)}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-black/10 bg-white px-2"
                          >
                            Salin
                          </button>
                          {wa ? (
                            <a
                              href={wa}
                              target="_blank"
                              rel="noreferrer"
                              data-testid="wa-link"
                              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-emerald-600 px-2 text-white"
                            >
                              WA
                            </a>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setEditing(guest)}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-black/10 bg-white px-2"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              startTransition(async () => {
                                const result = await deleteGuestAction(guest.id);
                                setNotice(result.message ?? null);
                                router.refresh();
                              })
                            }
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-1 text-red-600"
                          >
                            ✕
                          </button>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[0.7rem]">
            <span className="text-muted" data-testid="guest-count">
              {filtered.length} hasil · halaman {currentPage}/{totalPages}
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => {
                  setPage(currentPage - 1);
                  setScrollTop(0);
                }}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-black/10 bg-white px-2 disabled:opacity-40"
              >
                ←
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => {
                  setPage(currentPage + 1);
                  setScrollTop(0);
                }}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-black/10 bg-white px-2 disabled:opacity-40"
              >
                →
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {tab === 'grup' ? (
        <GroupsPanel
          invitation={invitation}
          groups={initialGroups}
          guests={initialGuests}
          onChanged={() => router.refresh()}
        />
      ) : null}

      {tab === 'whatsapp' ? (
        <WhatsAppPanel
          invitation={invitation}
          guests={initialGuests}
          publicBaseUrl={publicBaseUrl}
          template={template}
          selectedIds={waQueueIds}
          onChanged={() => router.refresh()}
          onQueueSelected={(ids) => {
            setWaQueueIds(ids);
            setTab('whatsapp');
          }}
          onTemplateChange={(next) => {
            setTemplate(next);
            templateRef.current = next;
            try {
              window.localStorage.setItem(`ud:wa-template:${invitation.id}`, next);
            } catch {
              // localStorage bisa diblokir; template tetap dipakai di sesi ini.
            }
          }}
        />
      ) : null}

      {tab === 'impor' ? (
        <ImportGuests
          invitation={invitation}
          plan={plan}
          existing={initialGuests}
          onDone={() => router.refresh()}
        />
      ) : null}

      {adding ? (
        <GuestFormDialog
          invitationId={invitation.id}
          groups={initialGroups}
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            router.refresh();
          }}
        />
      ) : null}

      {editing ? (
        <GuestFormDialog
          invitationId={invitation.id}
          groups={initialGroups}
          guest={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}
