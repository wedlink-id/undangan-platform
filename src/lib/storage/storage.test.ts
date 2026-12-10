import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  PRIVATE_BUCKET,
  PUBLIC_BUCKET,
  SIGNED_URL_TTL_SECONDS,
  createSupabaseStorage,
  localDiskStorage,
  resetStorageForTesting,
} from '@/lib/storage';

/** Klien Supabase tiruan: hanya method storage yang dipakai adapter. */
function fakeClient() {
  const uploads: { bucket: string; key: string; options: unknown }[] = [];
  const signedRequests: { bucket: string; key: string; expires: number }[] = [];
  const removed: { bucket: string; keys: string[] }[] = [];

  const client = {
    storage: {
      from(bucket: string) {
        return {
          async upload(key: string, _buffer: Buffer, options: unknown) {
            uploads.push({ bucket, key, options });
            return { data: { path: key }, error: null };
          },
          getPublicUrl(key: string) {
            return { data: { publicUrl: `https://cdn.test/${bucket}/${key}` } };
          },
          async createSignedUrl(key: string, expires: number) {
            signedRequests.push({ bucket, key, expires });
            return { data: { signedUrl: `https://cdn.test/signed/${bucket}/${key}?t=${expires}` } };
          },
          async remove(keys: string[]) {
            removed.push({ bucket, keys });
            return { data: null, error: null };
          },
        };
      },
    },
  } as unknown as SupabaseClient;

  return { client, uploads, signedRequests, removed };
}

describe('storage: adapter Supabase', () => {
  beforeEach(() => {
    resetStorageForTesting();
  });

  it('menyimpan berkas publik ke bucket public-media dan mengembalikan URL publik', async () => {
    const { client, uploads } = fakeClient();
    const storage = createSupabaseStorage(client, 'public');

    const stored = await storage.put({
      key: 'inv-1/gallery/a.webp',
      buffer: Buffer.from('x'),
      contentType: 'image/webp',
    });

    expect(uploads[0]?.bucket).toBe(PUBLIC_BUCKET);
    expect(stored.visibility).toBe('public');
    expect(stored.url).toBe('https://cdn.test/public-media/inv-1/gallery/a.webp');
  });

  it('berkas privat TIDAK mendapat URL publik permanen', async () => {
    const { client, uploads } = fakeClient();
    const storage = createSupabaseStorage(client, 'public');

    const stored = await storage.put({
      key: 'proofs/inv-1/order-1/a.pdf',
      buffer: Buffer.from('x'),
      contentType: 'application/pdf',
      visibility: 'private',
    });

    expect(uploads[0]?.bucket).toBe(PRIVATE_BUCKET);
    expect(stored.visibility).toBe('private');
    expect(stored.url.startsWith('https://')).toBe(false);
    expect(stored.url).toBe('supabase://private-media/proofs/inv-1/order-1/a.pdf');
  });

  it('signed URL dibuat untuk berkas privat dengan masa berlaku pendek', async () => {
    const { client, signedRequests } = fakeClient();
    const storage = createSupabaseStorage(client, 'public');

    const url = await storage.signedUrl(
      'supabase://private-media/proofs/inv-1/order-1/a.pdf',
      SIGNED_URL_TTL_SECONDS,
    );

    expect(signedRequests[0]).toEqual({
      bucket: PRIVATE_BUCKET,
      key: 'proofs/inv-1/order-1/a.pdf',
      expires: SIGNED_URL_TTL_SECONDS,
    });
    expect(url).toContain('/signed/private-media/');
    expect(SIGNED_URL_TTL_SECONDS).toBeLessThanOrEqual(600);
  });

  it('URL publik yang tersimpan tetap bisa dibaca ulang sebagai key', async () => {
    const { client, signedRequests } = fakeClient();
    const storage = createSupabaseStorage(client, 'public');

    await storage.signedUrl('https://cdn.test/public-media/inv-1/x.webp');
    expect(signedRequests).toHaveLength(0); // publik tidak butuh signed URL
  });
});

describe('storage: adapter disk lokal', () => {
  it('menandai berkas sebagai publik dan mengembalikan path /uploads', async () => {
    const stored = await localDiskStorage.put({
      key: '__test__/noop.txt',
      buffer: Buffer.from('x'),
      contentType: 'text/plain',
    });
    expect(stored.url).toBe('/uploads/__test__/noop.txt');
    await localDiskStorage.remove(stored.key);
  });

  it('menolak key dengan path traversal', async () => {
    await expect(
      localDiskStorage.put({
        key: '../escape.txt',
        buffer: Buffer.from('x'),
        contentType: 'text/plain',
      }),
    ).rejects.toThrow(/tidak valid/i);
  });
});

describe('storage: pemilihan adapter mengikuti env', () => {
  beforeEach(() => {
    resetStorageForTesting();
    vi.resetModules();
    vi.unstubAllEnvs();
  });

  it('produksi tanpa Supabase → gagal jelas, bukan menulis ke disk', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
    vi.stubEnv('ENV_STRICT', '1');

    vi.doMock('@/lib/env', () => ({
      isSupabaseConfigured: false,
      isMockAllowed: false,
    }));

    const { getStorage } = await import('@/lib/storage');
    expect(() => getStorage()).toThrow(/Supabase Storage/);
    vi.doUnmock('@/lib/env');
  });

  it('dev dengan ALLOW_MOCK=1 memakai disk lokal', async () => {
    vi.doMock('@/lib/env', () => ({
      isSupabaseConfigured: false,
      isMockAllowed: true,
    }));

    const { getStorage, localDiskStorage: local } = await import('@/lib/storage');
    expect(getStorage()).toBe(local);
    vi.doUnmock('@/lib/env');
  });
});

describe('seed dev: penjaga database lokal', () => {
  const devSeed = readFileSync(join(process.cwd(), 'supabase', 'seed.dev.sql'), 'utf8');
  const prodSeed = readFileSync(join(process.cwd(), 'supabase', 'seed.prod.sql'), 'utf8');

  it('seed.dev.sql diawali penjaga yang melempar exception', () => {
    expect(devSeed).toContain('raise exception');
    expect(devSeed).toContain('inet_server_addr()');
    expect(devSeed).toMatch(/app\.seed_allow_remote/);
  });

  it('seed.dev.sql memang berisi akun demo (alasan penjaga ada)', () => {
    expect(devSeed).toContain('superadmin@undangan.test');
    expect(devSeed).toContain('Rahasia123!');
  });

  it('seed.prod.sql tidak berisi akun atau kata sandi apa pun', () => {
    expect(prodSeed).not.toMatch(/auth\.users/i);
    expect(prodSeed).not.toMatch(/Rahasia123/);
    expect(prodSeed).not.toMatch(/@undangan\.test/);
  });

  it('seed.prod.sql idempoten (semua insert memakai on conflict)', () => {
    // Buang komentar dulu: komentar menjelaskan "on conflict" dan akan salah hitung.
    const sql = prodSeed
      .split('\n')
      .filter((line) => !line.trimStart().startsWith('--'))
      .join('\n');
    const inserts = sql.match(/insert into/gi) ?? [];
    const conflicts = sql.match(/on conflict/gi) ?? [];
    expect(inserts.length).toBeGreaterThan(0);
    expect(conflicts.length).toBe(inserts.length);
  });
});
