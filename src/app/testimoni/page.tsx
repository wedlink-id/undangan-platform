import type { Metadata } from 'next';
import { marketingOgImage } from '@/lib/seo/jsonld';
import Link from 'next/link';
import { ReviewForm } from '@/components/marketing/ReviewForm';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { Eyebrow } from '@/components/marketing/ui';
import { listApprovedReviews } from '@/lib/reviews/store';

export const metadata: Metadata = {
  title: 'Testimoni pemakai',
  description:
    'Ulasan dari pemakai undangan digital platform ini. Ulasan diperiksa admin sebelum tayang; tidak ada ulasan contoh yang dikarang.',
  alternates: { canonical: '/testimoni' },
  openGraph: {
    images: [
      {
        url: marketingOgImage({
          title: 'Testimoni pengguna',
          subtitle: 'Ulasan yang sudah melewati moderasi',
          kind: 'testimoni',
        }),
        width: 1200,
        height: 630,
      },
    ],
  },
};

/** Selalu render data terbaru setelah moderasi (bukan halaman statis). */
export const dynamic = 'force-dynamic';

export default function TestimoniPage() {
  const reviews = listApprovedReviews();

  return (
    <>
      <SiteHeader />
      <main id="konten" className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
        <Eyebrow>Testimoni</Eyebrow>
        <h1 className="font-display mt-1.5 text-3xl leading-tight text-balance">
          Cerita dari yang <span className="font-script text-primary">sudah memakai</span>
        </h1>
        <p className="text-muted mt-2 max-w-2xl text-sm leading-relaxed">
          Semua ulasan di halaman ini dikirim sendiri oleh pemakai dan diperiksa admin sebelum
          tayang. Kami tidak menampilkan ulasan contoh atau nama karangan.
        </p>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <section aria-labelledby="daftar-title">
            <h2 id="daftar-title" className="font-display text-lg">
              Ulasan tayang ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <div
                data-testid="reviews-empty"
                className="mt-2 rounded-[22px] border border-dashed border-black/15 bg-white/70 p-6 text-center"
              >
                <p className="text-sm font-semibold">Belum ada ulasan yang tayang</p>
                <p className="text-muted mt-1 text-xs">
                  Ulasan pertama akan muncul di sini setelah dikirim dan disetujui admin. Punya
                  pengalaman memakai undangan ini? Tulis di formulir sebelah.
                </p>
              </div>
            ) : (
              <ul className="mt-2 space-y-2" data-testid="reviews-list">
                {reviews.map((review) => (
                  <li key={review.id} className="rounded-[22px] border border-black/5 bg-white p-4">
                    <p className="text-[#c9a24b]" aria-label={`${review.stars} dari 5 bintang`}>
                      {'★'.repeat(review.stars)}
                      <span className="text-black/15">{'★'.repeat(5 - review.stars)}</span>
                    </p>
                    <p className="mt-1.5 text-[0.82rem] leading-relaxed">“{review.quote}”</p>
                    <p className="text-muted mt-2 text-[0.68rem]">
                      {review.name} · {review.month}
                      {review.invitationCode ? ` · ${review.invitationCode}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="form-title">
            <h2 id="form-title" className="font-display text-lg">
              Kirim ulasan
            </h2>
            <p className="text-muted mt-1 mb-2 text-xs">
              Tulis setelah undangan Anda aktif. Ulasan masuk antrean moderasi dan biasanya tayang
              dalam 1–2 hari kerja.
            </p>
            <ReviewForm />
          </section>
        </div>

        <p className="text-muted mt-6 text-xs">
          Ingin mengulas lewat jalur lain?{' '}
          <Link href="/kontak" className="text-primary font-semibold underline underline-offset-4">
            Hubungi kami
          </Link>
          .
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
