import { dedupeCheckinQueue, type CheckinMethod } from '@/lib/checkin/queue-core';

/**
 * Antrean check-in offline (Fase 20A lanjutan).
 *
 * Saat sinyal venue buruk, usher tetap mencatat kedatangan: item disimpan di
 * perangkat (localStorage) lalu dikirim ulang saat online. Server tetap penentu
 * akhir — `checkin_events` punya indeks unik per tamu, jadi kiriman ganda tidak
 * pernah menghasilkan dua kehadiran.
 *
 * Modul ini murni: penyimpanan disuntikkan sehingga bisa diuji tanpa browser.
 */

export const QUEUE_KEY = 'ud_checkin_queue_v1';

export interface QueuedCheckin {
  /** Kunci lokal unik (bukan id server). */
  id: string;
  invitationId: string;
  /** Diisi bila usher memilih dari daftar nama. */
  guestId?: string;
  /** Diisi bila usher memindai/menempel token QR. */
  qrToken?: string;
  method: CheckinMethod;
  pax: number;
  /** ISO timestamp saat dicatat di perangkat. */
  at: string;
}

export interface QueueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function isQueuedCheckin(value: unknown): value is QueuedCheckin {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.invitationId === 'string' &&
    (typeof item.guestId === 'string' || typeof item.qrToken === 'string') &&
    typeof item.pax === 'number' &&
    typeof item.at === 'string'
  );
}

/** Baca antrean; data rusak diabaikan, bukan membuat aplikasi gagal. */
export function readQueue(storage: QueueStorage, invitationId?: string): QueuedCheckin[] {
  const raw = storage.getItem(QUEUE_KEY);
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const items = parsed.filter(isQueuedCheckin);
  const scoped = invitationId ? items.filter((item) => item.invitationId === invitationId) : items;
  return scoped.sort((a, b) => a.at.localeCompare(b.at));
}

function writeQueue(storage: QueueStorage, items: QueuedCheckin[]): void {
  if (items.length === 0) {
    storage.removeItem(QUEUE_KEY);
    return;
  }
  storage.setItem(QUEUE_KEY, JSON.stringify(items));
}

/**
 * Tambahkan satu kehadiran ke antrean. Item dengan tamu/token yang sama
 * digabung (yang pertama dipertahankan) supaya usher yang menekan dua kali
 * tidak mengirim dua baris.
 */
export function enqueueCheckin(
  storage: QueueStorage,
  item: QueuedCheckin,
  options: { id?: () => string } = {},
): QueuedCheckin[] {
  const all = readQueue(storage);
  const duplicate = all.some(
    (existing) =>
      existing.invitationId === item.invitationId &&
      ((item.guestId && existing.guestId === item.guestId) ||
        (item.qrToken && existing.qrToken === item.qrToken)),
  );
  const next = duplicate
    ? all
    : [...all, { ...item, id: item.id || (options.id ?? (() => localId()))() }];
  writeQueue(storage, next);
  return next;
}

/** Hapus item yang sudah diterima server (atau memang sudah pernah check-in). */
export function removeQueued(storage: QueueStorage, ids: readonly string[]): QueuedCheckin[] {
  const drop = new Set(ids);
  const next = readQueue(storage).filter((item) => !drop.has(item.id));
  writeQueue(storage, next);
  return next;
}

export function clearQueue(storage: QueueStorage): void {
  storage.removeItem(QUEUE_KEY);
}

/**
 * Item yang masih perlu dikirim: buang yang tamunya sudah tercatat di server.
 * Memakai aturan dedupe yang sama dengan server agar hasilnya konsisten.
 */
export function pendingForServer(
  storage: QueueStorage,
  serverGuestIds: readonly string[],
): QueuedCheckin[] {
  const queue = readQueue(storage);
  const keep = new Set(
    dedupeCheckinQueue(
      serverGuestIds,
      queue
        .filter((item) => item.guestId)
        .map((item) => ({
          guestId: item.guestId as string,
          method: item.method,
          pax: item.pax,
          at: item.at,
        })),
    ).map((item) => item.guestId),
  );
  // Item berbasis token tidak bisa dicocokkan tanpa membuka token di klien,
  // jadi selalu dikirim; server akan menolak duplikatnya dengan aman.
  return queue.filter((item) => !item.guestId || keep.has(item.guestId));
}

/** Kunci lokal unik tanpa dependensi luar. */
export function localId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
