import { NextResponse, type NextRequest } from 'next/server';
import { draftCutoff, isAuthorizedCron } from '@/lib/invitations/cleanup';
import { getAdminRepositories } from '@/lib/repositories/server';

export const dynamic = 'force-dynamic';

/**
 * GET /api/cron/cleanup-drafts — pembersihan draf akun belum-terverifikasi
 * (docs/21 §3.5, ROADMAP fase 25B butir 5).
 *
 * Dijadwalkan harian lewat `vercel.json`. Hanya draf `status = 'draft'` milik
 * akun yang belum memverifikasi email dan berumur lebih dari 7 hari yang
 * dihapus; undangan trial/aktif tidak pernah disentuh (aturan ada di
 * `lib/invitations/cleanup.ts` dan di RPC `purge_stale_drafts`).
 *
 * Tanpa `CRON_SECRET` endpoint ini **menolak semua permintaan** (fail-closed),
 * supaya salah konfigurasi tidak membuka penghapusan data ke publik.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const secret = process.env.CRON_SECRET;
  if (!isAuthorizedCron(request.headers.get('authorization'), secret)) {
    return NextResponse.json(
      { ok: false, error: 'tidak-berhak' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const cutoff = draftCutoff();
  try {
    const result = await (await getAdminRepositories()).invitations.purgeStaleDrafts(cutoff);
    // Log terstruktur satu baris per eksekusi: inilah yang dibaca di Vercel Cron Logs.
    // eslint-disable-next-line no-console -- hasil cron harus tercatat di log platform
    console.info(
      `[cron] cleanup-drafts before=${cutoff.toISOString()} deleted=${result.deleted}` +
        (result.slugs.length > 0 ? ` slugs=${result.slugs.join(',')}` : ''),
    );
    return NextResponse.json(
      { ok: true, before: cutoff.toISOString(), deleted: result.deleted },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'gagal';
    console.error('[cron] cleanup-drafts gagal:', message);
    return NextResponse.json(
      { ok: false, error: 'gagal' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
