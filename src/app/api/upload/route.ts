import { NextResponse } from 'next/server';
import sharp from 'sharp';
import { requireSession } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { checkGalleryLimit } from '@/lib/plans/limits';
import { canUploadOwnMusic } from '@/lib/music/library';
import { getStorage } from '@/lib/storage';
import {
  IMAGE_RULES,
  buildStorageKey,
  validateUpload,
  type UploadKind,
} from '@/lib/upload/validate';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

const KINDS: UploadKind[] = ['couple', 'gallery', 'story', 'cover', 'qris', 'music'];

function isKind(value: string): value is UploadKind {
  return (KINDS as string[]).includes(value);
}

/**
 * Upload gambar/musik undangan.
 * - Wajib login & pemilik undangan (tenant check di repository).
 * - Validasi mime/ukuran (whitelist) SEBELUM diproses.
 * - Gambar: rotate (EXIF) → resize/crop → WebP (metadata EXIF hilang karena
 *   sharp tidak menyalin metadata kecuali `withMetadata()`).
 * - Musik: hanya Premium+, MP3 ≤ 3 MB.
 */
export async function POST(request: Request): Promise<Response> {
  const session = await requireSession();

  const limit = await rateLimit({ key: `upload:${session.id}`, limit: 40, windowSec: 600 });
  if (!limit.success) {
    return NextResponse.json(
      { error: 'Terlalu banyak unggahan. Coba lagi nanti.' },
      { status: 429 },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400 });
  }

  const invitationId = String(form.get('invitationId') ?? '');
  const kindRaw = String(form.get('kind') ?? '');
  const file = form.get('file');

  if (!invitationId || !isKind(kindRaw) || !(file instanceof File)) {
    return NextResponse.json({ error: 'Data unggahan tidak lengkap.' }, { status: 400 });
  }
  const kind = kindRaw;

  const repositories = await getUserRepositories();
  const actor = { id: session.id, role: session.role };
  const invitation = await repositories.invitations.get(actor, invitationId);
  if (!invitation) {
    return NextResponse.json({ error: 'Undangan tidak ditemukan.' }, { status: 404 });
  }

  const validation = validateUpload({
    kind,
    mime: file.type,
    size: file.size,
    filename: file.name,
  });
  if (!validation.ok) {
    return NextResponse.json({ error: validation.message }, { status: 400 });
  }

  const plan = await repositories.plans.get(invitation.plan);

  if (kind === 'music' && !canUploadOwnMusic(invitation.plan)) {
    return NextResponse.json(
      { error: 'Unggah musik sendiri hanya untuk paket Premium ke atas.' },
      { status: 403 },
    );
  }

  if (kind === 'gallery' && plan) {
    const quota = checkGalleryLimit(plan, invitation.content.gallery.length, 1);
    if (!quota.ok) {
      return NextResponse.json({ error: quota.message }, { status: 403 });
    }
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const storage = getStorage();
  const id = crypto.randomUUID();

  try {
    if (kind === 'music') {
      const key = buildStorageKey(invitation.id, kind, id, 'mp3');
      const stored = await storage.put({ key, buffer, contentType: 'audio/mpeg' });
      return NextResponse.json({ url: stored.url, kind, size: stored.size });
    }

    const rules = IMAGE_RULES[kind];
    const pipeline = sharp(buffer, { failOn: 'none' }).rotate();
    const resized =
      rules.fit === 'cover'
        ? pipeline.resize(rules.width, rules.height, { fit: 'cover', position: 'attention' })
        : pipeline.resize(rules.width, rules.height, { fit: 'inside', withoutEnlargement: true });

    const output = await resized.webp({ quality: rules.quality, effort: 4 }).toBuffer({
      resolveWithObject: true,
    });

    const key = buildStorageKey(invitation.id, kind, id, 'webp');
    const stored = await storage.put({ key, buffer: output.data, contentType: 'image/webp' });

    return NextResponse.json({
      url: stored.url,
      kind,
      width: output.info.width,
      height: output.info.height,
      size: stored.size,
    });
  } catch {
    return NextResponse.json({ error: 'Gagal memproses berkas.' }, { status: 500 });
  }
}
