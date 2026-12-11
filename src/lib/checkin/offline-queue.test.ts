import { describe, expect, it } from 'vitest';
import {
  QUEUE_KEY,
  clearQueue,
  enqueueCheckin,
  pendingForServer,
  readQueue,
  removeQueued,
  type QueueStorage,
} from '@/lib/checkin/offline-queue';

function memoryStorage(): QueueStorage & { dump: () => string | null } {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
    dump: () => map.get(QUEUE_KEY) ?? null,
  };
}

const item = {
  id: 'q1',
  invitationId: 'inv-1',
  guestId: 'g1',
  method: 'cari' as const,
  pax: 2,
  at: '2026-06-13T10:00:00.000Z',
};

describe('antrean check-in offline', () => {
  it('menambah item dan membacanya kembali', () => {
    const storage = memoryStorage();
    enqueueCheckin(storage, item);
    expect(readQueue(storage)).toHaveLength(1);
    expect(readQueue(storage)[0]).toMatchObject({ guestId: 'g1', pax: 2 });
  });

  it('menggabung tamu yang sama (tekan dua kali) tanpa menggandakan', () => {
    const storage = memoryStorage();
    enqueueCheckin(storage, item);
    enqueueCheckin(storage, { ...item, id: 'q2', at: '2026-06-13T10:00:05.000Z' });
    expect(readQueue(storage)).toHaveLength(1);
  });

  it('mengabaikan data rusak dan item undangan lain', () => {
    const storage = memoryStorage();
    storage.setItem(QUEUE_KEY, '{"bukan":"array"}');
    expect(readQueue(storage)).toEqual([]);

    enqueueCheckin(storage, item);
    enqueueCheckin(storage, { ...item, id: 'q3', invitationId: 'inv-2' });
    expect(readQueue(storage, 'inv-1')).toHaveLength(1);
    expect(readQueue(storage, 'inv-2')).toHaveLength(1);
  });

  it('membuang item yang sudah diterima server', () => {
    const storage = memoryStorage();
    enqueueCheckin(storage, item);
    enqueueCheckin(storage, { ...item, id: 'q2', guestId: 'g2' });
    const left = removeQueued(storage, ['q1']);
    expect(left.map((entry) => entry.guestId)).toEqual(['g2']);
  });

  it('melewati tamu yang sudah tercatat di server saat sinkronisasi', () => {
    const storage = memoryStorage();
    enqueueCheckin(storage, item);
    enqueueCheckin(storage, { ...item, id: 'q2', guestId: 'g2' });
    enqueueCheckin(storage, { ...item, id: 'q3', guestId: undefined, qrToken: 'abc' });

    const pending = pendingForServer(storage, ['g1']);
    expect(pending.map((entry) => entry.id).sort()).toEqual(['q2', 'q3']);
  });

  it('clearQueue mengosongkan penyimpanan', () => {
    const storage = memoryStorage();
    enqueueCheckin(storage, item);
    clearQueue(storage);
    expect(storage.dump()).toBeNull();
  });
});
