import type { Metadata } from 'next';
import { marketingOgImage } from '@/lib/seo/jsonld';
import Link from 'next/link';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { Eyebrow } from '@/components/marketing/ui';
import { LegalReviewNotice } from '@/components/marketing/LegalReviewNotice';

export const metadata: Metadata = {
  title: 'Syarat & ketentuan',
  description:
    'Ketentuan pemakaian platform undangan digital: masa aktif, pembayaran, isi undangan, pembatalan, dan tanggung jawab pemilik acara.',
  alternates: { canonical: '/syarat' },
  openGraph: {
    images: [
      {
        url: marketingOgImage({
          title: 'Syarat & ketentuan',
          subtitle: 'Ketentuan layanan undangan digital',
          kind: 'legal',
        }),
        width: 1200,
        height: 630,
      },
    ],
  },
};

const SECTIONS = [
  {
    id: 'layanan',
    title: '1. Layanan',
    body: [
      'Platform ini menyediakan pembuatan undangan pernikahan digital beserta tautan pribadi per tamu, RSVP, ucapan, dan fitur pendocil lain yang tercantum pada halaman harga.',
      'Sebagian layanan (buku tamu digital, Reveal Date, program vendor) belum tersedia dan ditandai "segera hadir". Menandai minat tidak menimbulkan kewajiban pembayaran.',
    ],
  },
  {
    id: 'akun',
    title: '2. Akun dan data',
    body: [
      'Anda bertanggung jawab menjaga kata sandi akun. Semua perubahan pada undangan tercatat atas nama akun tersebut.',
      'Data mempelai, tamu, dan ucapan yang Anda masukkan adalah tanggung jawab Anda. Mohon hanya memasukkan data tamu yang Anda perlukan untuk mengirim undangan.',
    ],
  },
  {
    id: 'pembayaran',
    title: '3. Pembayaran dan aktivasi',
    body: [
      'Harga paket dibayar sekali per undangan dan dibaca dari daftar paket yang berlaku saat pembayaran. Biaya administrasi penyedia pembayaran dihitung terpisah.',
      'Undangan berstatus aktif setelah pembayaran terverifikasi. Masa coba tiga hari dimulai saat undangan pertama dibuat.',
    ],
  },
  {
    id: 'isi',
    title: '4. Isi undangan',
    body: [
      'Anda menjamin memiliki hak atas foto, musik, dan teks yang diunggah. Kami dapat menonaktifkan undangan yang memuat materi tanpa izin atau konten terlarang.',
      'Konten undangan tetap milik Anda; kami hanya menyimpannya untuk menampilkan undangan kepada tamu yang Anda beri tautan.',
    ],
  },
  {
    id: 'pembatalan',
    title: '5. Pembatalan dan pengembalian',
    body: [
      'Pembatalan sebelum undangan diaktifkan tidak dikenakan biaya. Setelah aktif, pembayaran tidak dapat dikembalikan karena layanan sudah dipakai.',
      'Bila terjadi kesalahan sistem yang membuat undangan tidak dapat diakses, kami akan memperbaikinya atau mengembalikan pembayaran sesuai ketentuan yang berlaku.',
    ],
  },
  {
    id: 'perubahan',
    title: '6. Perubahan ketentuan',
    body: [
      'Ketentuan dapat diperbarui seiring penambahan fitur. Perubahan berlaku setelah dipublikasikan di halaman ini, dan tidak berlaku surut untuk undangan yang sudah aktif.',
    ],
  },
] as const;

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main id="konten" className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <Eyebrow>Legal</Eyebrow>
        <h1 className="font-display mt-1.5 text-3xl leading-tight">
          Syarat &amp; <span className="font-script text-primary">ketentuan</span>
        </h1>
        <p className="text-muted mt-2 text-sm">
          Ringkasan aturan pemakaian platform. Ditulis dengan bahasa sehari-hari, bukan salinan
          dokumen pihak lain.
        </p>

        <LegalReviewNotice />

        <nav
          aria-label="Daftar bagian"
          className="mt-5 rounded-2xl bg-white p-4 ring-1 ring-black/5"
        >
          <ul className="grid gap-1 text-xs sm:grid-cols-2">
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="text-muted hover:text-ink underline-offset-4 hover:underline"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-6 space-y-6">
          {SECTIONS.map((section) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
              <h2 id={`${section.id}-title`} className="font-display text-lg">
                {section.title}
              </h2>
              <ul className="text-muted mt-1.5 space-y-1.5 text-[0.82rem] leading-relaxed">
                {section.body
                  .filter((paragraph) => paragraph.length > 0)
                  .map((paragraph) => (
                    <li key={paragraph} className="flex gap-2">
                      <span aria-hidden="true">·</span>
                      {paragraph}
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>

        <p className="text-muted mt-8 text-xs">
          Ada yang perlu ditanyakan?{' '}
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
