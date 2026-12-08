import type { Metadata } from 'next';
import { marketingOgImage } from '@/lib/seo/jsonld';
import Link from 'next/link';
import { FaqAccordion } from '@/components/marketing/FaqAccordion';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { SoonBadge, SurfaceCard } from '@/components/marketing/ui';
import { waLinkFor } from '@/lib/contact';

export const metadata: Metadata = {
  title: 'Reveal Date — video pengumuman tanggal',
  description:
    'Buat video pengumuman tanggal pernikahan dari template: isi nama dan tanggal, lalu unduh MP4 untuk story dan WhatsApp. Segera hadir.',
  alternates: { canonical: '/reveal-date' },
  openGraph: {
    images: [
      {
        url: marketingOgImage({
          title: 'Reveal date',
          subtitle: 'Video pengumuman tanggal, siap dibagikan',
          kind: 'reveal-date',
        }),
        width: 1200,
        height: 630,
      },
    ],
  },
};

const STEPS = [
  { number: '1', title: 'Pilih template', text: 'Tiap template punya gerak dan palet sendiri.' },
  {
    number: '2',
    title: 'Isi nama & tanggal',
    text: 'Cukup dua isian; tidak perlu aplikasi edit video.',
  },
  { number: '3', title: 'Unduh MP4', text: 'Siap unggah ke story, status WhatsApp, atau reels.' },
] as const;

const USES = [
  'Pengumuman tanggal sebelum undangan resmi dibagikan.',
  'Pengingat tujuh hari sebelum acara.',
  'Ucapan terima kasih setelah acara selesai.',
] as const;

const FAQ = [
  {
    question: 'Berapa lama videonya?',
    answer: 'Rencananya 10–20 detik, cukup untuk story tanpa terpotong.',
  },
  {
    question: 'Apakah bisa diganti musiknya?',
    answer:
      'Template memakai musik yang sudah berlisensi untuk platform ini. Unggah lagu sendiri direncanakan menyusul.',
  },
  {
    question: 'Apakah termasuk semua paket?',
    answer:
      'Reveal Date diposisikan sebagai add-on; paket Luxury mendapat satu video gratis saat fitur dibuka.',
  },
] as const;

export default function RevealDatePage() {
  return (
    <>
      <SiteHeader />
      <main id="konten" className="pb-10">
        <section className="px-4 pt-8 pb-4 sm:px-6">
          <div className="mx-auto w-full max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-primary text-[0.62rem] font-semibold tracking-[0.24em] uppercase">
                Reveal Date
              </p>
              <SoonBadge label="Segera hadir" />
            </div>
            <h1 className="font-display mt-1.5 text-3xl leading-tight text-balance sm:text-4xl">
              Umumkan tanggal, <span className="font-script text-primary">tanpa aplikasi edit</span>
            </h1>
            <p className="text-muted mt-2 text-sm leading-relaxed">
              Pilih template, isi nama dan tanggal, lalu unduh video pendek untuk story. Cocok
              dipakai sebelum undangan resmi disebar.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={waLinkFor('Halo, saya ingin masuk daftar tunggu Reveal Date.')}
                target="_blank"
                rel="noreferrer"
                data-testid="reveal-interest"
                className="rounded-2xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Masuk daftar tunggu
              </a>
              <Link
                href="/pricelist#tambahan"
                className="rounded-2xl border border-black/10 bg-white px-5 py-2.5 text-sm font-semibold"
              >
                Lihat paket
              </Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="langkah-title" className="px-4 py-6 sm:px-6">
          <div className="mx-auto grid w-full max-w-5xl gap-4 lg:grid-cols-[1fr_0.9fr]">
            <div>
              <h2 id="langkah-title" className="font-display text-2xl">
                Tiga langkah
              </h2>
              <ol className="mt-3 grid gap-2" data-testid="reveal-steps">
                {STEPS.map((step) => (
                  <li key={step.number} className="rounded-2xl bg-white p-3 ring-1 ring-black/5">
                    <span className="text-primary font-display text-lg">{step.number}</span>
                    <p className="text-sm font-semibold">{step.title}</p>
                    <p className="text-muted mt-0.5 text-[0.7rem]">{step.text}</p>
                  </li>
                ))}
              </ol>
              <div className="mt-3">
                <SurfaceCard tone="cream">
                  <p className="text-[0.78rem] font-semibold">Cocok untuk</p>
                  <ul className="text-muted mt-1 space-y-1 text-[0.7rem]">
                    {USES.map((use) => (
                      <li key={use}>· {use}</li>
                    ))}
                  </ul>
                </SurfaceCard>
              </div>
            </div>

            {/* Pratinjau bingkai video 9:16 — rangka, bukan klaim rekaman nyata */}
            <div className="mx-auto w-full max-w-[15rem]">
              <div
                aria-hidden="true"
                className="relative aspect-[9/16] overflow-hidden rounded-[24px] border border-black/10 bg-[linear-gradient(160deg,#f6efe8,#c9a24b_55%,#e11d48)] p-4 text-center text-white"
              >
                <p className="mt-8 text-[0.55rem] tracking-[0.28em] uppercase opacity-80">
                  Save the date
                </p>
                <p className="font-script mt-2 text-3xl leading-tight">12 Juni 2027</p>
                <p className="mt-2 text-[0.6rem] tracking-[0.2em] uppercase opacity-90">Bandung</p>
                <p className="absolute inset-x-4 bottom-6 text-[0.6rem] opacity-80">
                  Laras &amp; Bima
                </p>
              </div>
              <p className="text-muted mt-2 text-center text-[0.65rem]">
                Rangka pratinjau template, bukan video jadi.
              </p>
            </div>
          </div>
        </section>

        <FaqAccordion id="faq-reveal" items={FAQ} title="Pertanyaan soal Reveal Date" />
      </main>
      <SiteFooter />
    </>
  );
}
