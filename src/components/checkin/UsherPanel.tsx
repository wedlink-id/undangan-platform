'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Alert, Badge, Card } from '@/components/ui/card';
import { usherCheckInAction, usherSignOutAction } from '@/features/checkin/usher-actions';
import {
  enqueueCheckin,
  localId,
  pendingForServer,
  readQueue,
  removeQueued,
  type QueuedCheckin,
} from '@/lib/checkin/offline-queue';

export interface UsherGuest {
  id: string;
  name: string;
  code: string;
  paxLimit: number;
}

export interface UsherEntry {
  id: string;
  guestId: string;
  guestName: string;
  arrivalNo: number;
  pax: number;
  method: string;
}

interface Props {
  slug: string;
  invitationId: string;
  usherName: string;
  guests: UsherGuest[];
  entries: UsherEntry[];
  summary: { guests: number; checkedIn: number; totalPax: number };
}

/**
 * Panel check-in untuk perangkat usher (Fase 20A lanjutan).
 *
 * Sinyal di venue sering buruk, jadi setiap check-in yang gagal terkirim
 * **disimpan di perangkat** lalu dikirim ulang saat online. Server tetap
 * penentu akhir: kehadiran ganda ditolak (satu tamu satu baris), sehingga
 * sinkronisasi berulang aman.
 */
export function UsherPanel({ slug, invitationId, usherName, guests, entries, summary }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState('');
  const [token, setToken] = useState('');
  const [pax, setPax] = useState<number | ''>('');
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [greeting, setGreeting] = useState<{ name: string; arrivalNo: number } | null>(null);
  const [queue, setQueue] = useState<QueuedCheckin[]>([]);
  const [online, setOnline] = useState(true);
  const syncing = useRef(false);

  const refreshQueue = useCallback(() => {
    if (typeof window === 'undefined') return;
    setQueue(readQueue(window.localStorage, invitationId));
  }, [invitationId]);

  const sync = useCallback(async () => {
    if (syncing.current || typeof window === 'undefined') return;
    const pendingItems = pendingForServer(
      window.localStorage,
      entries.map((entry) => entry.guestId),
    );
    if (pendingItems.length === 0) {
      refreshQueue();
      return;
    }
    syncing.current = true;
    const done: string[] = [];
    try {
      for (const item of pendingItems) {
        try {
          const result = await usherCheckInAction({
            slug,
            guestId: item.guestId,
            token: item.qrToken,
            pax: item.pax,
          });
          // Sukses atau sudah tercatat lebih dulu: keduanya berarti item selesai.
          if (result.status === 'ok' || /sudah|tercatat/i.test(result.message)) {
            done.push(item.id);
          }
        } catch {
          // Masih offline: hentikan, sisanya dicoba lagi nanti.
          break;
        }
      }
    } finally {
      if (done.length > 0) removeQueued(window.localStorage, done);
      syncing.current = false;
      refreshQueue();
      if (done.length > 0) router.refresh();
    }
  }, [entries, refreshQueue, router, slug]);

  useEffect(() => {
    setOnline(navigator.onLine);
    refreshQueue();
    const handleOnline = (): void => {
      setOnline(true);
      void sync();
    };
    const handleOffline = (): void => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    if (navigator.onLine) void sync();
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
    // Sengaja hanya saat mount: sinkronisasi berikutnya dipicu event online.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const queuedGuestIds = useMemo(
    () => new Set(queue.map((item) => item.guestId).filter(Boolean) as string[]),
    [queue],
  );
  const checkedIds = useMemo(() => {
    const set = new Set(entries.map((entry) => entry.guestId));
    for (const id of queuedGuestIds) set.add(id);
    return set;
  }, [entries, queuedGuestIds]);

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

  const saveOffline = (item: Omit<QueuedCheckin, 'id' | 'at' | 'invitationId'>): void => {
    const next = enqueueCheckin(
      window.localStorage,
      {
        ...item,
        id: localId(),
        invitationId,
        at: new Date().toISOString(),
      },
      { id: localId },
    );
    setQueue(next.filter((entry) => entry.invitationId === invitationId));
    setNotice({
      tone: 'success',
      text: 'Tersimpan di perangkat (offline). Akan disinkronkan otomatis saat sinyal kembali.',
    });
    setToken('');
  };

  const handleResult = (
    result: Awaited<ReturnType<typeof usherCheckInAction>>,
    fallback?: () => void,
  ): void => {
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
    fallback?.();
  };

  const submitGuest = (guestId: string): void => {
    setNotice(null);
    if (!navigator.onLine) {
      saveOffline({ guestId, method: 'cari', pax: pax === '' ? 1 : pax });
      return;
    }
    startTransition(async () => {
      try {
        const result = await usherCheckInAction({
          slug,
          guestId,
          pax: pax === '' ? undefined : pax,
        });
        handleResult(result, () => router.refresh());
      } catch {
        saveOffline({ guestId, method: 'cari', pax: pax === '' ? 1 : pax });
      }
    });
  };

  const submitToken = (): void => {
    if (!token.trim()) return;
    setNotice(null);
    if (!navigator.onLine) {
      saveOffline({ qrToken: token.trim(), method: 'qr', pax: pax === '' ? 1 : pax });
      return;
    }
    startTransition(async () => {
      try {
        const result = await usherCheckInAction({
          slug,
          token,
          pax: pax === '' ? undefined : pax,
        });
        handleResult(result, () => router.refresh());
      } catch {
        saveOffline({ qrToken: token.trim(), method: 'qr', pax: pax === '' ? 1 : pax });
      }
    });
  };

  const signOut = (): void => {
    startTransition(async () => {
      await usherSignOutAction();
      router.refresh();
    });
  };

  return (
    <div className="space-y-3" data-testid="usher-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-muted text-[0.62rem] tracking-[0.18em] uppercase">Mode usher</p>
          <p className="text-xs font-semibold">{usherName || 'Usher'}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={online ? 'primary' : 'muted'}>
            {online ? 'Online' : `Offline · ${queue.length} antre`}
          </Badge>
          <Button variant="outline" size="sm" onClick={signOut} disabled={pending}>
            Keluar
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { label: 'Tamu diundang', value: summary.guests },
          { label: 'Sudah hadir', value: summary.checkedIn },
          { label: 'Total orang', value: summary.totalPax },
        ].map((item) => (
          <Card key={item.label} className="px-2 py-2 text-center">
            <p className="font-display text-lg">{item.value}</p>
            <p className="text-muted text-[0.55rem]">{item.label}</p>
          </Card>
        ))}
      </div>

      {queue.length > 0 ? (
        <Alert tone="info" className="flex items-center justify-between gap-2">
          <span data-testid="usher-queue-count">
            {queue.length} check-in menunggu sinkronisasi.
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void sync()}
            disabled={!online || syncing.current}
            data-testid="usher-sync"
          >
            Sinkronkan
          </Button>
        </Alert>
      ) : null}

      {notice ? (
        <Alert tone={notice.tone === 'success' ? 'success' : 'error'}>{notice.text}</Alert>
      ) : null}

      {greeting ? (
        <div
          className="border-primary/30 bg-primary/[0.06] rounded-2xl border px-4 py-3 text-center"
          data-testid="usher-greeting"
        >
          <p className="text-muted text-[0.62rem] tracking-[0.2em] uppercase">Selamat datang</p>
          <p className="font-display text-lg">{greeting.name}</p>
          <p className="text-muted text-[0.68rem]">Kedatangan #{greeting.arrivalNo}</p>
        </div>
      ) : null}

      <Card className="space-y-2">
        <label htmlFor="usher-token" className="text-xs font-semibold">
          Tempel token QR tamu
        </label>
        <div className="flex gap-2">
          <input
            id="usher-token"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            placeholder="32 karakter"
            autoComplete="off"
            data-testid="usher-token-input"
            className="w-full rounded-xl border border-black/10 px-3 py-2 font-mono text-xs"
          />
          <Button onClick={submitToken} disabled={pending} data-testid="usher-token-submit">
            Catat
          </Button>
        </div>
      </Card>

      <Card className="space-y-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <label htmlFor="usher-search" className="text-xs font-semibold">
            Cari nama tamu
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
              data-testid="usher-pax"
              className="ml-1 w-16 rounded-lg border border-black/10 px-2 py-1 text-xs"
            />
          </label>
        </div>
        <input
          id="usher-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Nama tamu atau kode"
          data-testid="usher-search"
          className="w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
        />

        <ul className="divide-y divide-black/5" data-testid="usher-guest-list">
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
                  <Badge tone="primary">
                    {queuedGuestIds.has(guest.id) ? 'Menunggu sinkron' : 'Hadir'}
                  </Badge>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={pending}
                    onClick={() => submitGuest(guest.id)}
                    data-testid={`usher-guest-${guest.id}`}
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
        <h2 className="text-sm font-semibold">Kedatangan terakhir</h2>
        <ul className="space-y-1 text-xs" data-testid="usher-recent">
          {[...entries]
            .sort((a, b) => b.arrivalNo - a.arrivalNo)
            .slice(0, 8)
            .map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-2">
                <span className="truncate">
                  #{entry.arrivalNo} · {entry.guestName}
                </span>
                <span className="text-muted shrink-0">{entry.pax} orang</span>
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
