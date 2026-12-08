import type { Metadata } from 'next';
import Link from 'next/link';
import { waLinkFor } from '@/lib/contact';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { Eyebrow } from '@/components/marketing/ui';

export const metadata: Metadata = {
  title: 'Program vendor — segera hadir',
  description:
    'Program vendor untuk perencana pernikahan dan studio: kelola undangan klien dengan nama usaha sendiri. Halaman lengkap sedang disiapkan.',
  alternates: { canonical: '/vendor' },
  robots: { index: false, follow: true },
};

/**
 * Halaman sementara program vendor. Ditautkan dari navbar, jadi tidak boleh
 * 404; isinya jujur menyebut fitur belum tersedia dan menawarkan WhatsApp,
 * tanpa angka atau janji yang dikarang. Halaman penuh menyusul di Fase 12B.
 */
export default function VendorPage() {
  return (
    <>
      <SiteHeader />
      <main id="konten" className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
        <Eyebrow>Program vendor</Eyebrow>
        <h1 className="font-display mt-1.5 text-3xl leading-tight text-balance">
          Kelola undangan klien dengan{' '}
          <span className="font-script text-primary">nama usaha Anda</span>
        </h1>
        <p className="text-muted mt-2 text-sm leading-relaxed">
          Halaman program vendor (white-label, kalkulator keuntungan, dan pendaftaran vendor) sedang
          disiapkan. Sebelum rilis, kami tetap menerima kerja sama lewat WhatsApp.
        </p>

        <div className="mt-5 rounded-[24px] border border-black/5 bg-white p-4">
          <p className="text-sm font-semibold">Yang sedang kami siapkan</p>
          <ul className="text-muted mt-1.5 space-y-1 text-[0.75rem]">
            <li>· Nama usaha dan logo Anda tampil di undangan klien.</li>
            <li>· Undangan klien dikelola dalam satu dasbor.</li>
            <li>· Kalkulator keuntungan berdasarkan harga paket.</li>
          </ul>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={waLinkFor('Halo, saya ingin bertanya tentang program vendor.')}
            target="_blank"
            rel="noreferrer"
            className="rounded-2xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Tanya lewat WhatsApp
          </a>
          <Link
            href="/pricelist"
            className="rounded-2xl border border-black/10 bg-white px-5 py-2.5 text-sm font-semibold"
          >
            Lihat paket dulu
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
