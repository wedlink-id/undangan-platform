import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, normalize, sep } from 'node:path';

export interface StoredFile {
  url: string;
  key: string;
  size: number;
}

export interface StorageAdapter {
  put(input: { key: string; buffer: Buffer; contentType: string }): Promise<StoredFile>;
  remove(keyOrUrl: string): Promise<void>;
}

/**
 * Storage lokal (mock) — berkas ditulis ke `public/uploads/`.
 * Di produksi adapter Supabase Storage akan dipakai tanpa mengubah pemanggil
 * (docs/04 §storage: folder `invitations/{id}/` hanya ditulis pemilik).
 */
const ROOT = join(process.cwd(), 'public', 'uploads');

function safePath(key: string): string {
  const normalized = normalize(key).replace(/^([/\\])+/, '');
  if (normalized.split(sep).includes('..')) {
    throw new Error('Path storage tidak valid.');
  }
  return join(ROOT, normalized);
}

export const localDiskStorage: StorageAdapter = {
  async put({ key, buffer }) {
    const target = safePath(key);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, buffer);
    return { url: `/uploads/${key}`, key, size: buffer.byteLength };
  },

  async remove(keyOrUrl) {
    const key = keyOrUrl.startsWith('/uploads/') ? keyOrUrl.slice('/uploads/'.length) : keyOrUrl;
    if (!key.startsWith('http')) {
      await unlink(safePath(key)).catch(() => undefined);
    }
  },
};

export function getStorage(): StorageAdapter {
  return localDiskStorage;
}
