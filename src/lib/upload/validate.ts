/**
 * Validasi upload (dipakai server route & unit test).
 * Prinsip: whitelist mime + batas ukuran + nama file tidak pernah dipercaya.
 */

export type UploadKind = 'couple' | 'gallery' | 'story' | 'cover' | 'qris' | 'music';

export const UPLOAD_LIMITS = {
  image: 8 * 1024 * 1024,
  music: 3 * 1024 * 1024,
} as const;

export const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const ALLOWED_AUDIO_MIME = ['audio/mpeg', 'audio/mp3'] as const;

export const UPLOAD_KIND_LABEL: Record<UploadKind, string> = {
  couple: 'Foto mempelai',
  gallery: 'Foto galeri',
  story: 'Foto love story',
  cover: 'Latar cover',
  qris: 'Gambar QRIS',
  music: 'Musik latar',
};

export interface UploadCandidate {
  kind: UploadKind;
  mime: string;
  size: number;
  filename?: string;
}

export type UploadValidation =
  { ok: true; isImage: boolean; maxBytes: number } | { ok: false; message: string };

export function validateUpload(candidate: UploadCandidate): UploadValidation {
  const { kind, mime, size, filename = '' } = candidate;

  if (!Number.isFinite(size) || size <= 0) {
    return { ok: false, message: 'File kosong atau tidak terbaca.' };
  }

  const lowerName = filename.toLowerCase();
  // Tolak format berbahaya walau mime dipalsukan.
  if (/\.(svg|svgz|gif|html?|js|mjs|php|exe|sh)$/.test(lowerName)) {
    return { ok: false, message: 'Format file tidak diizinkan (hanya JPG/PNG/WebP).' };
  }
  if (size > UPLOAD_LIMITS.image) {
    return { ok: false, message: 'Ukuran file maksimal 8 MB.' };
  }

  if (kind === 'music') {
    if (!ALLOWED_AUDIO_MIME.includes(mime as (typeof ALLOWED_AUDIO_MIME)[number])) {
      return { ok: false, message: 'Musik harus berformat MP3.' };
    }
    if (!lowerName.endsWith('.mp3')) {
      return { ok: false, message: 'Berkas musik harus berekstensi .mp3.' };
    }
    if (size > UPLOAD_LIMITS.music) {
      return { ok: false, message: 'Ukuran MP3 maksimal 3 MB.' };
    }
    return { ok: true, isImage: false, maxBytes: UPLOAD_LIMITS.music };
  }

  if (!ALLOWED_IMAGE_MIME.includes(mime as (typeof ALLOWED_IMAGE_MIME)[number])) {
    return { ok: false, message: 'Hanya gambar JPG, PNG, atau WebP.' };
  }
  return { ok: true, isImage: true, maxBytes: UPLOAD_LIMITS.image };
}

/** Ukuran & posisi crop untuk tiap jenis gambar (docs/07). */
export const IMAGE_RULES: Record<
  Exclude<UploadKind, 'music'>,
  { width: number; height: number; fit: 'cover' | 'inside'; quality: number }
> = {
  couple: { width: 900, height: 1200, fit: 'cover', quality: 84 },
  gallery: { width: 1600, height: 1600, fit: 'inside', quality: 80 },
  story: { width: 1200, height: 1200, fit: 'inside', quality: 80 },
  cover: { width: 1080, height: 1920, fit: 'cover', quality: 82 },
  qris: { width: 720, height: 720, fit: 'inside', quality: 88 },
};

/** Key penyimpanan: `<invitationId>/<kind>/<uuid>.<ext>` (tanpa nama asli user). */
export function buildStorageKey(
  invitationId: string,
  kind: UploadKind,
  id: string,
  extension: 'webp' | 'mp3',
): string {
  const safeId = invitationId.replace(/[^a-zA-Z0-9-]/g, '');
  const safeUuid = id.replace(/[^a-zA-Z0-9-]/g, '');
  return `${safeId}/${kind}/${safeUuid}.${extension}`;
}
