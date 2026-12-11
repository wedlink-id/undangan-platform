'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { Alert, Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { checkInByTokenAction, checkInGuestAction } from '@/features/checkin/actions';
import type { CheckinEntryDTO, GuestDTO } from '@/types/dto';

interface Props {
  invitationId: string;
  guests: GuestDTO[];
  entries: CheckinEntryDTO[];
  summary: { guests: number; checkedIn: number; totalPax: number };
  ticketHref: string;
}

/**
 * Panel check-in hari H (Fase 20A).
 *
 * Dua jalur: pindai/tempel token QR, atau cari nama tamu (tamu lupa membawa QR).
 * Perangkat usher memakai sesi pemilik undangan; PIN terpisah per acara dan
 * antrean offline menyusul di 20A lanjutan.
 */
export function CheckinPanel({ invitationId, guests, entries, summary, ticketHref }: Props) {
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState('');
  const [token, setToken] = useState('');
  const [pax, setPax] = useState<number | ''>('');
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [greeting, setGreeting] = useState<{ name: string; arrivalNo: number } | null>(null);

  const checkedIds = useMemo(() => new Set(entries.map((entry) => entry.guestId)), [entries]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return guests.slice(0, 12);
    return guests
      .filter(
        (guest) =>
          guest.name.toLowerCase().includes(needle) || guest.code.toLowerCase().includes(needle),
      )
      .slice(0, 12);
  }, [guests, query]);

  const handleResult = (result: Awaited<ReturnType<typeof checkInGuestAction>>): void => {
    if (result.status === 'error') {
      setNotice({ tone: 'error', text: result.message });
      return;
    }
    setNotice({
      tone: 'success',
      text: `${result.guestName} tercatat hadir (kedatangan #${result.arrivalNo}, ${result.pax} orang).`,
    });
    setGreeting({ name: result.guestName, arrivalNo: result.arrivalNo });
    setToken('');
  };

  const submitToken = (): void => {
    if (!token.trim()) return;
    setNotice(null);
    startTransition(async () => {
      try {
        const result = await checkInByTokenAction({
          invitationId,
          token,
          pax: pax === '' ? undefined : pax,
        });
        handleResult(result);
      } catch (error) {
        console.error('checkin token gagal', error);
        setNotice({ tone: 'error', text: 'Gagal menghubungi server. Coba lagi.' });
      }
    });
  };

  const submitGuest = (guestId: string): void => {
    setNotice(null);
    startTransition(async () => {
      try {
        const result = await checkInGuestAction({
          invitationId,
          guestId,
          pax: pax === '' ? undefined : pax,
        });
        handleResult(result);
      } catch (error) {
        console.error('checkin tamu gagal', error);
        setNotice({ tone: 'error', text: 'Gagal menghubungi server. Coba lagi.' });
      }
    });
  };

  return (
    <div className="space-y-4" data-testid="checkin-panel">
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: 'Tamu diundang', value: summary.guests },
          { label: 'Sudah hadir', value: summary.checkedIn },
          { label: 'Total orang hadir', value: summary.totalPax },
        ].map((item) => (
          <Card key={item.label} className="px-3 py-2 text-center">
            <p className="font-display text-xl" data-testid={`checkin-stat-${item.label}`}>
              {item.value}
            </p>
            <p className="text-muted text-[0.62rem]">{item.label}</p>
          </Card>
        ))}
      </div>

      {notice ? (
        <Alert tone={notice.tone === 'success' ? 'success' : 'error'}>{notice.text}</Alert>
      ) : null}

      {greeting ? (
        <div
          className="border-primary/30 bg-primary/[0.06] rounded-2xl border px-4 py-3 text-center"
          data-testid="checkin-greeting"
        >
          <p className="text-muted text-[0.62rem] tracking-[0.2em] uppercase">Selamat datang</p>
          <p className="font-display text-lg">{greeting.name}</p>
          <p className="text-muted text-[0.68rem]">Kedatangan #{greeting.arrivalNo}</p>
        </div>
      ) : null}

      <Card className="space-y-2" data-testid="checkin-token-form">
        <label htmlFor="checkin-token" className="text-xs font-semibold">
          Pindai atau tempel token QR tamu
        </label>
        <div className="flex gap-2">
          <input
            id="checkin-token"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            placeholder="32 karakter dari QR tiket"
            autoComplete="off"
            data-testid="checkin-token-input"
            className="w-full rounded-xl border border-black/10 px-3 py-2 font-mono text-xs"
          />
          <Button onClick={submitToken} disabled={pending} data-testid="checkin-token-submit">
            Catat
          </Button>
        </div>
        <p className="text-muted text-[0.62rem]">
          Token berbeda dari kode tamu di tautan undangan. Kartu QR tamu bisa dicetak dari{' '}
          <Link href={ticketHref} className="underline underline-offset-4">
            halaman tiket
          </Link>
          .
        </p>
      </Card>

      <Card className="space-y-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <label htmlFor="checkin-search" className="text-xs font-semibold">
            Tamu lupa membawa QR? Cari namanya
          </label>
          <label className="text-[0.62rem]">
            Jumlah orang
            <input
              type="number"
              min={1}
              max={50}
              value={pax}
              onChange={(event) =>
                setPax(event.target.value === '' ? '' : Number(event.target.value))
              }
              data-testid="checkin-pax"
              className="ml-1 w-16 rounded-lg border border-black/10 px-2 py-1 text-xs"
            />
          </label>
        </div>
        <input
          id="checkin-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Nama tamu atau kode"
          data-testid="checkin-search"
          className="w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
        />

        <ul className="divide-y divide-black/5" data-testid="checkin-guest-list">
          {filtered.map((guest) => {
            const already = checkedIds.has(guest.id);
            return (
              <li key={guest.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{guest.name}</p>
                  <p className="text-muted text-[0.62rem]">
                    {guest.code} · maks {guest.paxLimit} orang
                  </p>
                </div>
                {already ? (
                  <Badge tone="primary">Hadir</Badge>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={pending}
                    onClick={() => submitGuest(guest.id)}
                    data-testid={`checkin-guest-${guest.id}`}
                  >
                    Catat hadir
                  </Button>
                )}
              </li>
            );
          })}
          {filtered.length === 0 ? (
            <li className="text-muted py-3 text-xs">Tidak ada tamu yang cocok.</li>
          ) : null}
        </ul>
      </Card>

      <Card className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Kedatangan terakhir</h2>
          <Badge tone="muted">{entries.length} tamu</Badge>
        </div>
        <ul className="space-y-1 text-xs" data-testid="checkin-recent">
          {[...entries]
            .sort((a, b) => b.arrivalNo - a.arrivalNo)
            .slice(0, 10)
            .map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-2">
                <span className="truncate">
                  #{entry.arrivalNo} · {entry.guestName}
                </span>
                <span className="text-muted shrink-0">
                  {entry.pax} orang · {entry.method}
                </span>
              </li>
            ))}
          {entries.length === 0 ? (
            <li className="text-muted py-2">Belum ada tamu yang check-in.</li>
          ) : null}
        </ul>
      </Card>
    </div>
  );
}
