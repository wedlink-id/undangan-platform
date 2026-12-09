import type { Metadata } from 'next';
import { marketingOgImage } from '@/lib/seo/jsonld';
import Link from 'next/link';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { Eyebrow } from '@/components/marketing/ui';
import { LegalReviewNotice } from '@/components/marketing/LegalReviewNotice';
import { BRAND_NAME, BRAND_DOMAIN } from '@/lib/brand';
import { WHATSAPP_ADMIN } from '@/lib/contact';

export const metadata: Metadata = {
  title: 'Kebijakan privasi',
  description:
    'Data apa yang kami simpan, untuk apa, berapa lama, dan bagaimana Anda bisa meminta penghapusan data undangan serta data tamu.',
  alternates: { canonical: '/privasi' },
  openGraph: {
    images: [
      {
        url: marketingOgImage({
          title: 'Kebijakan privasi',
          subtitle: 'Data yang kami simpan dan hak Anda',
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
    id: 'data-anda',
    title: '1. Data yang disimpan',
    bullets: [
      'Data akun: nama, email, dan kata sandi terenkripsi (hash).',
      'Data undangan: nama mempelai, tanggal & lokasi acara, foto, musik, dan teks yang Anda isi.',
      'Data tamu: nama, sapaan, nomor telepon (bila diisi), status RSVP, dan ucapan yang dikirim tamu.',
      'Data teknis: waktu buka undangan dan jenis perangkat, dipakai untuk memperbaiki tampilan.',
    ],
  },
  {
    id: 'tujuan',
    title: '2. Untuk apa data dipakai',
    bullets: [
      'Menampilkan undangan kepada tamu yang Anda beri tautan.',
      'Menghitung rekap RSVP, ucapan, dan kuota paket.',
      'Mengirim pengingat atau tautan undangan bila Anda memakai fitur kirim massal.',
      'Tidak untuk iklan pihak ketiga. Kami tidak menjual data tamu.',
    ],
  },
  {
    id: 'pribadi',
    title: '3. Undangan pribadi tidak diindeks',
    bullets: [
      'Undangan memakai pengaturan `noindex` sehingga tidak muncul di mesin pencari.',
      'Tautan per tamu memuat kode tamu; membagikan tautan berarti membagikan akses ke undangan itu.',
      'Halaman marketing (beranda, katalog, harga) memang diindeks agar orang bisa menemukan layanan ini.',
    ],
  },
  {
    id: 'penyimpanan',
    title: '4. Berapa lama data disimpan',
    bullets: [
      'Data undangan aktif disimpan selama paket berlaku.',
      'Bila masa coba berakhir tanpa aktivasi, data disimpan 30 hari untuk masa tenggang, lalu diarsipkan.',
      'Anda dapat meminta penghapusan lebih cepat lewat halaman kontak.',
    ],
  },
  {
    id: 'hak',
    title: '5. Hak Anda',
    bullets: [
      'Meminta salinan data undangan dan daftar tamu dalam format yang bisa dibaca.',
      'Meminta perbaikan data yang keliru.',
      'Meminta penghapusan undangan beserta data tamunya.',
      'Menarik izin pemakaian foto: foto akan dihapus dari penyimpanan kami.',
    ],
  },
  {
    id: 'keamanan',
    title: '6. Keamanan',
    bullets: [
      'Akses data dibatasi per akun dengan aturan keamanan di lapisan basis data.',
      'Tamu tidak dapat membaca data tamu lain, termasuk nomor telepon dan ucapan yang belum ditampilkan.',
      'Kata sandi disimpan sebagai hash dan tidak pernah ditampilkan kembali.',
    ],
  },
] as const;

export default function PrivacyPage() {
  const contactHref = WHATSAPP_ADMIN ? `https://wa.me/${WHATSAPP_ADMIN}` : 'https://wa.me/';

  return (
    <>
      <SiteHeader />
      <main id="konten" className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <Eyebrow>Legal</Eyebrow>
        <h1 className="font-display mt-1.5 text-3xl leading-tight">
          Kebijakan <span className="font-script text-primary">privasi</span>
        </h1>
        <p className="text-muted mt-2 text-sm">
          {BRAND_NAME} ({BRAND_DOMAIN}) menyimpan data seminimal mungkin untuk menjalankan undangan
          Anda. Berikut rinciannya.
        </p>

        <LegalReviewNotice />

        <div className="mt-6 space-y-6">
          {SECTIONS.map((section) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
              <h2 id={`${section.id}-title`} className="font-display text-lg">
                {section.title}
              </h2>
              <ul className="text-muted mt-1.5 space-y-1.5 text-[0.82rem] leading-relaxed">
                {section.bullets.map((bullet) => (
                  <li key={bullet} className="flex gap-2">
                    <span aria-hidden="true">·</span>
                    {bullet}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-8 rounded-2xl bg-white p-4 ring-1 ring-black/5">
          <p className="text-sm font-semibold">Minta salinan atau penghapusan data</p>
          <p className="text-muted mt-1 text-xs">
            Sebutkan slug undangan Anda agar kami bisa menemukan datanya. Permintaan diproses
            maksimal 7 hari kerja.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <a
              href={contactHref}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"
            >
              Hubungi lewat WhatsApp
            </a>
            <Link
              href="/kontak"
              className="rounded-xl border border-black/10 px-4 py-2 text-xs font-semibold"
            >
              Halaman kontak
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
