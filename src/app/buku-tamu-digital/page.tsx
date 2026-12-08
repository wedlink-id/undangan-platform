import type { Metadata } from 'next';
import { marketingOgImage } from '@/lib/seo/jsonld';
import Link from 'next/link';
import { FaqAccordion } from '@/components/marketing/FaqAccordion';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { SoonBadge, SurfaceCard } from '@/components/marketing/ui';
import { waLinkFor } from '@/lib/contact';
import { GUESTBOOK } from '@/lib/marketing/copy';

export const metadata: Metadata = {
  title: 'Buku tamu digital hari H',
  description:
    'Aplikasi usher untuk hari acara: pindai QR tamu, layar sapa nama tamu, catat hadiah, dan unduh laporan kehadiran. Segera hadir sebagai add-on.',
  alternates: { canonical: '/buku-tamu-digital' },
  openGraph: {
    images: [
      {
        url: marketingOgImage({
          title: 'Buku tamu digital',
          subtitle: 'Pindai QR, sapa tamu, catat kehadiran',
          kind: 'buku-tamu',
        }),
        width: 1200,
        height: 630,
      },
    ],
  },
};

const BENEFITS = [
  {
    title: 'Tidak ada buku tulis yang hilang',
    text: 'Semua kehadiran, hadiah, dan pesan tersimpan di satu tempat dan bisa diunduh.',
  },
  {
    title: 'Usher cukup pakai HP',
    text: 'Tidak perlu perangkat khusus. Usher memindai QR dari undangan tamu atau mencari nama.',
  },
  {
    title: 'Layar sapa yang hangat',
    text: 'Nama tamu tampil besar di layar sambutan, bisa ditambah foto pasangan.',
  },
  {
    title: 'Laporan setelah acara',
    text: 'Rekap kehadiran per sesi, jumlah kursi terpakai, hadiah, dan pesan tamu dalam satu berkas.',
  },
] as const;

const FAQ = [
  {
    question: 'Apakah butuh internet di lokasi acara?',
    answer:
      'Untuk check-in dibutuhkan koneksi. Bila sinyal lemah, aplikasi menyimpan antrean dan mengirim ulang saat koneksi kembali.',
  },
  {
    question: 'Berapa perangkat yang bisa dipakai?',
    answer:
      'Satu akun acara bisa dipakai beberapa perangkat usher sekaligus; datanya tetap satu laporan.',
  },
  {
    question: 'Bisa dipakai tanpa undangan digital?',
    answer:
      'Bisa. Daftar tamu bisa diimpor dari Excel, jadi buku tamu tetap jalan meski undangan dibuat di tempat lain.',
  },
] as const;

export default function GuestbookPage() {
  return (
    <>
      <SiteHeader />
      <main id="konten" className="pb-10">
        <section className="px-4 pt-8 pb-4 sm:px-6">
          <div className="mx-auto w-full max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-primary text-[0.62rem] font-semibold tracking-[0.24em] uppercase">
                {GUESTBOOK.eyebrow}
              </p>
              <SoonBadge label={GUESTBOOK.status} />
            </div>
            <h1 className="font-display mt-1.5 text-3xl leading-tight text-balance sm:text-4xl">
              Meja penerima tamu, <span className="font-script text-primary">tanpa buku tulis</span>
            </h1>
            <p className="text-muted mt-2 text-sm leading-relaxed">{GUESTBOOK.lead}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={waLinkFor('Halo, saya ingin tahu kapan buku tamu digital tersedia.')}
                target="_blank"
                rel="noreferrer"
                data-testid="guestbook-interest"
                className="rounded-2xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Beri tahu saya saat tersedia
              </a>
              <Link
                href="/design"
                className="rounded-2xl border border-black/10 bg-white px-5 py-2.5 text-sm font-semibold"
              >
                Lihat desain undangan
              </Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="alur-title" className="px-4 py-6 sm:px-6">
          <div className="mx-auto w-full max-w-5xl">
            <h2 id="alur-title" className="font-display text-2xl">
              Lima langkah di hari acara
            </h2>
            <ol
              className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5"
              data-testid="guestbook-flow"
            >
              {GUESTBOOK.steps.map((step) => (
                <li key={step.number} className="rounded-2xl bg-white p-3 ring-1 ring-black/5">
                  <span className="text-primary font-display text-lg">{step.number}</span>
                  <p className="mt-1 text-[0.8rem] font-semibold">{step.title}</p>
                  <p className="text-muted mt-0.5 text-[0.68rem] leading-relaxed">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="untung-title" className="px-4 py-6 sm:px-6">
          <div className="mx-auto w-full max-w-5xl">
            <h2 id="untung-title" className="font-display text-2xl">
              Kenapa memakai buku tamu digital
            </h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {BENEFITS.map((benefit) => (
                <li key={benefit.title}>
                  <SurfaceCard className="h-full">
                    <p className="text-sm font-semibold">{benefit.title}</p>
                    <p className="text-muted mt-1 text-[0.72rem] leading-relaxed">{benefit.text}</p>
                  </SurfaceCard>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="tampilan-title" className="px-4 py-6 sm:px-6">
          <div className="mx-auto grid w-full max-w-5xl gap-3 sm:grid-cols-3">
            <h2 id="tampilan-title" className="sr-only">
              Tangkapan aplikasi
            </h2>
            <div className="rounded-[22px] bg-white p-3 ring-1 ring-black/5">
              <p className="text-[0.6rem] font-semibold tracking-[0.16em] uppercase">Cari tamu</p>
              <div className="mt-2 rounded-xl bg-black/[0.04] px-2.5 py-2 text-[0.7rem]">
                budi santoso
              </div>
              <ul className="mt-1.5 space-y-1 text-[0.68rem]">
                <li className="rounded-lg bg-[#fbf5f6] px-2 py-1.5">Budi Santoso · Meja 4</li>
                <li className="rounded-lg bg-[#fbf5f6] px-2 py-1.5">Budi Hartono · Meja 9</li>
              </ul>
            </div>
            <div className="rounded-[22px] bg-[#241a1e] p-3 text-center text-white">
              <p className="text-[0.55rem] tracking-[0.2em] uppercase opacity-70">layar sapa</p>
              <p className="font-script mt-1.5 text-2xl">Budi Santoso</p>
              <p className="mt-1 text-[0.6rem] opacity-75">Meja 4 · Keluarga mempelai wanita</p>
            </div>
            <div className="rounded-[22px] bg-white p-3 ring-1 ring-black/5">
              <p className="text-[0.6rem] font-semibold tracking-[0.16em] uppercase">Laporan</p>
              <ul className="text-muted mt-2 space-y-1 text-[0.68rem]">
                <li className="flex justify-between">
                  <span>Hadir</span>
                  <span className="text-ink font-semibold">142</span>
                </li>
                <li className="flex justify-between">
                  <span>Belum datang</span>
                  <span className="text-ink font-semibold">18</span>
                </li>
                <li className="flex justify-between">
                  <span>Pesan masuk</span>
                  <span className="text-ink font-semibold">96</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <FaqAccordion
          id="faq-buku-tamu"
          items={FAQ}
          title="Pertanyaan soal buku tamu"
          lead="Fitur ini belum bisa dipakai; pertanyaan di bawah menjelaskan rencananya."
        />

        <section className="px-4 py-6 sm:px-6">
          <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-2 rounded-[26px] bg-white p-6 text-center ring-1 ring-black/5">
            <p className="font-display text-xl">Mau jadi yang pertama mencoba?</p>
            <p className="text-muted text-sm">
              Tinggalkan pesan lewat WhatsApp, kami kabari saat add-on ini dibuka.
            </p>
            <a
              href={waLinkFor('Halo, saya ingin masuk daftar tunggu buku tamu digital.')}
              target="_blank"
              rel="noreferrer"
              className="rounded-2xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Chat WhatsApp
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
