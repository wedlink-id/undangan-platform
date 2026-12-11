import { NextResponse } from 'next/server';
import { getRepositories } from '@/lib/repositories';

/**
 * Manifest "tambahkan ke layar utama" untuk aplikasi usher (Fase 20A lanjutan).
 *
 * Dibuat per undangan supaya ikon yang dipasang langsung membuka acara yang
 * benar. Belum ada service worker: mode offline ditangani antrean di perangkat
 * (lihat `lib/checkin/offline-queue.ts`), bukan cache halaman.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<NextResponse> {
  const { slug } = await params;
  const invitation = await getRepositories().invitations.getPublic(slug);

  return NextResponse.json(
    {
      name: invitation ? `Buku tamu · ${slug}` : 'Aplikasi usher',
      short_name: 'Buku tamu',
      start_url: `/usher/${slug}`,
      scope: `/usher/${slug}`,
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#ffffff',
      theme_color: '#e11d48',
      icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
    },
    {
      headers: {
        // Manifest per acara: jangan di-cache selamanya oleh CDN.
        'cache-control': 'public, max-age=300',
      },
    },
  );
}
