import { describe, expect, it } from 'vitest';
import {
  draftCutoff,
  isAuthorizedCron,
  isPurgeableDraft,
  selectPurgeableDrafts,
  type DraftCandidate,
} from '@/lib/invitations/cleanup';

const NOW = new Date('2026-06-10T12:00:00.000Z');
const daysAgo = (days: number): string =>
  new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

const draft = (overrides: Partial<DraftCandidate> = {}): DraftCandidate => ({
  id: 'inv-1',
  status: 'draft',
  createdAt: daysAgo(10),
  ownerVerified: false,
  ...overrides,
});

describe('draftCutoff', () => {
  it('mundur tepat 7 hari dari sekarang', () => {
    expect(draftCutoff(NOW).toISOString()).toBe('2026-06-03T12:00:00.000Z');
  });

  it('bisa diatur untuk uji', () => {
    expect(draftCutoff(NOW, 1).toISOString()).toBe('2026-06-09T12:00:00.000Z');
  });
});

describe('isPurgeableDraft', () => {
  it('draf 10 hari milik akun belum terverifikasi dibersihkan', () => {
    expect(isPurgeableDraft(draft(), NOW)).toBe(true);
  });

  it('draf yang masih baru dipertahankan', () => {
    expect(isPurgeableDraft(draft({ createdAt: daysAgo(2) }), NOW)).toBe(false);
  });

  it('tepat 7 hari belum dihapus (batas ketat "lebih tua dari")', () => {
    expect(isPurgeableDraft(draft({ createdAt: daysAgo(7) }), NOW)).toBe(false);
  });

  it('undangan trial dan aktif tidak pernah dihapus', () => {
    expect(isPurgeableDraft(draft({ status: 'trial' }), NOW)).toBe(false);
    expect(isPurgeableDraft(draft({ status: 'active' }), NOW)).toBe(false);
    expect(isPurgeableDraft(draft({ status: 'expired' }), NOW)).toBe(false);
  });

  it('draf milik akun terverifikasi dipertahankan', () => {
    expect(isPurgeableDraft(draft({ ownerVerified: true }), NOW)).toBe(false);
  });

  it('tanggal rusak dianggap bukan sampah (tidak menghapus tanpa bukti)', () => {
    expect(isPurgeableDraft(draft({ createdAt: 'bukan-tanggal' }), NOW)).toBe(false);
  });
});

describe('selectPurgeableDrafts', () => {
  it('mengambil hanya yang memenuhi tiga syarat', () => {
    const ids = selectPurgeableDrafts(
      [
        draft({ id: 'hapus' }),
        draft({ id: 'baru', createdAt: daysAgo(1) }),
        draft({ id: 'terverifikasi', ownerVerified: true }),
        draft({ id: 'aktif', status: 'active' }),
      ],
      NOW,
    );
    expect(ids).toEqual(['hapus']);
  });

  it('daftar kosong menghasilkan daftar kosong', () => {
    expect(selectPurgeableDrafts([], NOW)).toEqual([]);
  });
});

describe('isAuthorizedCron', () => {
  const secret = 'rahasia-cron-uji';

  it('menerima Bearer yang cocok', () => {
    expect(isAuthorizedCron(`Bearer ${secret}`, secret)).toBe(true);
  });

  it('menolak tanpa header', () => {
    expect(isAuthorizedCron(null, secret)).toBe(false);
  });

  it('menolak skema selain Bearer', () => {
    expect(isAuthorizedCron(`Basic ${secret}`, secret)).toBe(false);
  });

  it('menolak token salah atau terpotong', () => {
    expect(isAuthorizedCron('Bearer rahasia-cron-ujx', secret)).toBe(false);
    expect(isAuthorizedCron('Bearer rahasia', secret)).toBe(false);
    expect(isAuthorizedCron('Bearer ', secret)).toBe(false);
  });

  it('fail-closed bila rahasia belum dikonfigurasi', () => {
    expect(isAuthorizedCron('Bearer apa-saja', undefined)).toBe(false);
    expect(isAuthorizedCron('Bearer apa-saja', '')).toBe(false);
    expect(isAuthorizedCron('Bearer apa-saja', '   ')).toBe(false);
    expect(isAuthorizedCron(null, undefined)).toBe(false);
  });
});
