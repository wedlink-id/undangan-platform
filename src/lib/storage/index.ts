import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, normalize, sep } from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isMockAllowed, isSupabaseConfigured } from '@/lib/env';
import { getSupabaseAdminClient } from '@/lib/auth/admin-user';

/**
 * Lapisan penyimpanan berkas.
 *
 * Dua adapter, dipilih otomatis:
 * - **Supabase Storage** bila Supabase dikonfigurasi (WAJIB di produksi).
 *   Bucket `public-media` untuk aset undangan yang boleh dilihat siapa saja,
 *   `private-media` untuk dokumen sensitif (bukti transfer) yang hanya bisa
 *   dibuka lewat signed URL berumur pendek.
 * - **Disk lokal** (`public/uploads/`) hanya untuk development/test
 *   (`ALLOW_MOCK=1`). Produksi tanpa Supabase akan gagal lewat `assertStorageMode()`.
 */

export type StorageVisibility = 'public' | 'private';

export interface StoredFile {
  url: string;
  key: string;
  size: number;
  visibility: StorageVisibility;
}

export interface StorageAdapter {
  put(input: {
    key: string;
    buffer: Buffer;
    contentType: string;
    visibility?: StorageVisibility;
  }): Promise<StoredFile>;
  remove(keyOrUrl: string): Promise<void>;
  /**
   * URL siap pakai untuk berkas privat. Untuk adapter lokal mengembalikan URL
   * statis (dev saja); untuk Supabase membuat signed URL berumur pendek.
   */
  signedUrl(keyOrUrl: string, expiresInSeconds?: number): Promise<string | null>;
}

export const PUBLIC_BUCKET = 'public-media';
export const PRIVATE_BUCKET = 'private-media';

/** Umur signed URL default: 5 menit — cukup untuk membuka bukti bayar. */
export const SIGNED_URL_TTL_SECONDS = 300;

/* -------------------------------------------------------------------------- */
/* Adapter disk lokal (dev/test)                                              */
/* -------------------------------------------------------------------------- */

const ROOT = join(process.cwd(), 'public', 'uploads');

function safePath(key: string): string {
  const normalized = normalize(key).replace(/^([/\\])+/, '');
  if (normalized.split(sep).includes('..')) {
    throw new Error('Path storage tidak valid.');
  }
  return join(ROOT, normalized);
}

export const localDiskStorage: StorageAdapter = {
  async put({ key, buffer, visibility = 'public' }) {
    const target = safePath(key);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, buffer);
    return { url: `/uploads/${key}`, key, size: buffer.byteLength, visibility };
  },

  async remove(keyOrUrl) {
    const key = keyOrUrl.startsWith('/uploads/') ? keyOrUrl.slice('/uploads/'.length) : keyOrUrl;
    if (!key.startsWith('http')) {
      await unlink(safePath(key)).catch(() => undefined);
    }
  },

  async signedUrl(keyOrUrl) {
    // Disk lokal tidak punya konsep signed URL; berkas memang publik di dev.
    const key = keyOrUrl.startsWith('/uploads/') ? keyOrUrl.slice('/uploads/'.length) : keyOrUrl;
    return `/uploads/${key}`;
  },
};

/* -------------------------------------------------------------------------- */
/* Adapter Supabase Storage                                                   */
/* -------------------------------------------------------------------------- */

function bucketFor(visibility: StorageVisibility): string {
  return visibility === 'private' ? PRIVATE_BUCKET : PUBLIC_BUCKET;
}

function keyFromUrl(url: string, bucket: string): string {
  const marker = `/storage/v1/object/public/${bucket}/`;
  const signedMarker = `/storage/v1/object/sign/${bucket}/`;
  if (url.includes(marker)) return decodeURIComponent(url.split(marker)[1] ?? '');
  if (url.includes(signedMarker)) {
    const rest = url.split(signedMarker)[1] ?? '';
    return decodeURIComponent(rest.split('?')[0] ?? '');
  }
  return url;
}

export function createSupabaseStorage(
  client: SupabaseClient,
  defaultVisibility: StorageVisibility,
) {
  return {
    async put({ key, buffer, contentType, visibility = defaultVisibility }) {
      const bucket = bucketFor(visibility);
      const { error } = await client.storage.from(bucket).upload(key, buffer, {
        contentType,
        upsert: false,
        cacheControl: '31536000',
      });
      if (error) {
        throw new Error(`Gagal mengunggah berkas ke ${bucket}: ${error.message}`);
      }

      if (visibility === 'private') {
        // Jangan pernah menyimpan URL publik permanen untuk berkas privat.
        return { url: `supabase://${bucket}/${key}`, key, size: buffer.byteLength, visibility };
      }

      const { data } = client.storage.from(bucket).getPublicUrl(key);
      return { url: data.publicUrl, key, size: buffer.byteLength, visibility };
    },

    async remove(keyOrUrl) {
      for (const visibility of ['public', 'private'] as const) {
        const bucket = bucketFor(visibility);
        const key = keyFromUrl(keyOrUrl, bucket);
        const result = await client.storage.from(bucket).remove([key]);
        if (!result.error) return;
      }
    },

    async signedUrl(keyOrUrl, expiresInSeconds = SIGNED_URL_TTL_SECONDS) {
      // `supabase://bucket/key` = penanda berkas privat.
      if (keyOrUrl.startsWith('supabase://')) {
        const withoutScheme = keyOrUrl.slice('supabase://'.length);
        const slash = withoutScheme.indexOf('/');
        const bucket = withoutScheme.slice(0, slash);
        const key = withoutScheme.slice(slash + 1);
        const { data, error } = await client.storage
          .from(bucket)
          .createSignedUrl(key, expiresInSeconds);
        if (error || !data?.signedUrl) return null;
        return data.signedUrl;
      }

      const publicKey = keyFromUrl(keyOrUrl, PUBLIC_BUCKET);
      const { data } = client.storage.from(PUBLIC_BUCKET).getPublicUrl(publicKey);
      return data.publicUrl;
    },
  } satisfies StorageAdapter;
}

/* -------------------------------------------------------------------------- */
/* Pemilihan adapter                                                          */
/* -------------------------------------------------------------------------- */

let configured: StorageAdapter | null = null;

/**
 * Ambil adapter aktif. Urutan:
 * 1. Supabase Storage (produksi & lokal yang punya kunci).
 * 2. Disk lokal — hanya bila `ALLOW_MOCK=1` di luar produksi.
 * 3. Selain itu: gagal jelas (produksi tidak boleh menulis ke disk Vercel).
 */
export function getStorage(): StorageAdapter {
  if (configured) return configured;

  if (isSupabaseConfigured) {
    configured = createSupabaseStorage(getSupabaseAdminClient(), 'public');
    return configured;
  }

  if (isMockAllowed) {
    configured = localDiskStorage;
    return configured;
  }

  throw new Error(
    'Storage tidak tersedia: produksi wajib memakai Supabase Storage. Isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dan SUPABASE_SERVICE_ROLE_KEY. Disk lokal hanya untuk development (ALLOW_MOCK=1).',
  );
}

/**
 * Adapter khusus berkas privat (bukti transfer). Melempar bila Supabase belum
 * dikonfigurasi di produksi — tidak ada fallback ke folder publik.
 */
export function getPrivateStorage(): StorageAdapter {
  const adapter = getStorage();
  const original = adapter.put.bind(adapter);
  return {
    ...adapter,
    put: (input) => original({ ...input, visibility: 'private' }),
  };
}

/** Hanya untuk test: kosongkan adapter ter-cache. */
export function resetStorageForTesting(): void {
  configured = null;
}
