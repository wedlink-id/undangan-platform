import type { Metadata } from 'next';
import { marketingOgImage } from '@/lib/seo/jsonld';
import Link from 'next/link';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { Eyebrow } from '@/components/marketing/ui';
import { LegalReviewNotice } from '@/components/marketing/LegalReviewNotice';
import { BRAND_DOMAIN, BRAND_NAME } from '@/lib/brand';
import { waLinkFor } from '@/lib/contact';

export const metadata: Metadata = {
  title: 'Kontak',
  description:
    'Hubungi tim undangan digital lewat WhatsApp untuk pertanyaan paket, kendala teknis, kerja sama vendor, atau permintaan hapus data.',
  alternates: { canonical: '/kontak' },
  openGraph: {
    images: [
      {
        url: marketingOgImage({
          title: 'Hubungi kami',
          subtitle: 'Empat topik bantuan lewat WhatsApp',
          kind: 'kontak',
        }),
        width: 1200,
        height: 630,
      },
    ],
  },
};

const TOPICS = [
  {
    id: 'pesanan',
    title: 'Paket & pesanan',
    text: 'Bingung memilih paket, ingin naik paket, atau menanyakan status aktivasi undangan.',
    message: 'Halo, saya ingin bertanya tentang paket undangan.',
  },
  {
    id: 'teknis',
    title: 'Kendala teknis',
    text: 'Undangan tidak terbuka, foto gagal diunggah, atau musik tidak berbunyi di HP tamu.',
    message: 'Halo, saya mengalami kendala teknis pada undangan saya.',
  },
  {
    id: 'vendor',
    title: 'Kerja sama vendor',
    text: 'WO, MUA, fotografer, atau percetakan yang ingin menjual undangan dengan merek sendiri.',
    message: 'Halo, saya ingin bertanya tentang program vendor.',
  },
  {
    id: 'data',
    title: 'Data & privasi',
    text: 'Permintaan salinan data, penghapusan undangan, atau pertanyaan soal kebijakan privasi.',
    message: 'Halo, saya ingin mengajukan permintaan terkait data undangan saya.',
  },
] as const;

export default function ContactPage() {
  return (
    <>
      <SiteHeader />
      <main id="konten" className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <Eyebrow>Kontak</Eyebrow>
        <h1 className="font-display mt-1.5 text-3xl leading-tight">
          Bicara langsung dengan <span className="font-script text-primary">manusia</span>
        </h1>
        <p className="text-muted mt-2 text-sm">
          Kami membalas pada jam kerja (Senin–Sabtu, 09.00–18.00 WIB) lewat WhatsApp. Sebutkan slug
          undangan Anda bila sudah punya agar kami tidak menanyakan hal yang sama dua kali.
        </p>

        <LegalReviewNotice />

        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {TOPICS.map((topic) => (
            <li key={topic.id} className="rounded-[22px] border border-black/5 bg-white p-4">
              <p className="text-sm font-semibold">{topic.title}</p>
              <p className="text-muted mt-1 text-[0.72rem] leading-relaxed">{topic.text}</p>
              <a
                href={waLinkFor(topic.message)}
                target="_blank"
                rel="noreferrer"
                data-testid={`contact-${topic.id}`}
                className="mt-2 inline-flex rounded-xl bg-emerald-700 px-3 py-1.5 text-[0.7rem] font-semibold text-white"
              >
                Chat WhatsApp
              </a>
            </li>
          ))}
        </ul>

        <div className="mt-6 rounded-[22px] bg-white/70 p-4 ring-1 ring-black/5">
          <h2 className="font-display text-lg">Sebelum menghubungi</h2>
          <ul className="text-muted mt-1.5 space-y-1 text-[0.78rem]">
            <li>
              · Pertanyaan umum (masa aktif, boleh edit, cara bayar) sudah dijawab di{' '}
              <Link href="/#faq" className="text-primary underline underline-offset-4">
                FAQ beranda
              </Link>
              .
            </li>
            <li>
              · Perbandingan fitur tiap paket ada di{' '}
              <Link href="/pricelist" className="text-primary underline underline-offset-4">
                halaman harga
              </Link>
              .
            </li>
            <li>
              · Ketentuan layanan dan kebijakan privasi tersedia di{' '}
              <Link href="/syarat" className="text-primary underline underline-offset-4">
                syarat
              </Link>{' '}
              dan{' '}
              <Link href="/privasi" className="text-primary underline underline-offset-4">
                privasi
              </Link>
              .
            </li>
          </ul>
        </div>

        <p className="text-muted mt-6 text-xs">
          {BRAND_NAME} · {BRAND_DOMAIN}. Kami tidak memakai nomor telepon selain yang tercantum di
          tombol WhatsApp di atas.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
