import type { Metadata } from 'next';
import { marketingOgImage } from '@/lib/seo/jsonld';
import Link from 'next/link';
import { FaqAccordion } from '@/components/marketing/FaqAccordion';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { Eyebrow, SoonBadge, SurfaceCard } from '@/components/marketing/ui';
import { ProfitCalculator } from '@/components/marketing/vendor/ProfitCalculator';
import { waLinkFor } from '@/lib/contact';
import { formatRupiah } from '@/lib/marketing/plan-matrix';
import { PAYMENT_SETTINGS } from '@/lib/payments/pricing';
import { getRepositories } from '@/lib/repositories';
import {
  FALLBACK_LEVELS,
  FALLBACK_REWARDS,
  normalizeLevels,
  normalizeRewards,
} from '@/lib/vendor/config';

/**
 * Harga modal vendor dihitung dari tabel `plans`, jadi halaman ini dirender per
 * permintaan — sekaligus mencegah `next build` gagal saat database tidak
 * terjangkau.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Program vendor & reseller',
  description:
    'Jual undangan digital dengan nama usaha Anda sendiri: harga jual bebas, diskon modal bertingkat, dan kalkulator keuntungan yang menghitung dari harga paket.',
  alternates: { canonical: '/vendor' },
  openGraph: {
    images: [
      {
        url: marketingOgImage({
          title: 'Program vendor & reseller',
          subtitle: 'Buat undangan untuk klien, atur harga sendiri',
          kind: 'vendor',
        }),
        width: 1200,
        height: 630,
      },
    ],
  },
};

const BENEFITS = [
  {
    title: 'Harga jual bebas',
    text: 'Anda menentukan harga ke klien; modal dihitung dari harga paket dikurangi diskon level.',
  },
  {
    title: 'Nama usaha Anda tampil',
    text: 'Bagian penutup undangan menyebut usaha Anda, bukan merek platform.',
  },
  {
    title: 'Semua klien di satu tempat',
    text: 'Buat undangan klien, pantau status, dan buka dasbor tiap klien dari satu akun.',
  },
  {
    title: 'Diskon naik otomatis',
    text: 'Semakin banyak undangan aktif, semakin besar diskon modal — tanpa perlu negosiasi ulang.',
  },
] as const;

const FAQ = [
  {
    question: 'Apakah harus punya usaha resmi?',
    answer:
      'Tidak wajib. Perorangan yang sering mengerjakan undangan (mis. dekorasi, MUA, fotografi) juga bisa mendaftar.',
  },
  {
    question: 'Klien melihat harga modal saya?',
    answer:
      'Tidak. Klien hanya melihat undangan dan status aktif; harga modal serta diskon hanya terlihat di akun vendor.',
  },
  {
    question: 'Kapan kalkulator ini akurat?',
    answer:
      'Kalkulator memakai harga paket yang berlaku sekarang, biaya admin pembayaran, serta level dan tier reward dari konfigurasi program yang dikelola admin.',
  },
  {
    question: 'Bagaimana cara mulai?',
    answer:
      'Kirim pesan lewat WhatsApp dengan nama usaha dan jumlah undangan yang biasa Anda tangani per bulan. Kami bantu hitung paket awalnya.',
  },
] as const;

export default async function VendorPage() {
  const repositories = getRepositories();
  const plans = await repositories.plans.listActive();
  const ordered = [...plans].sort((a, b) => a.sortOrder - b.sortOrder);
  // Konfigurasi nyata (diubah super admin); fallback hanya bila tabel kosong.
  const levels = normalizeLevels(
    await repositories.vendors.getLevels().catch(() => FALLBACK_LEVELS),
  );
  const tiers = normalizeRewards(
    await repositories.vendors.getRewardTiers().catch(() => FALLBACK_REWARDS),
  );
  const cheapest = ordered[0];

  return (
    <>
      <SiteHeader />
      <main id="konten" className="pb-10">
        <section className="px-4 pt-8 pb-4 sm:px-6">
          <div className="mx-auto w-full max-w-3xl">
            <Eyebrow>Program vendor</Eyebrow>
            <h1 className="font-display mt-1.5 text-3xl leading-tight text-balance sm:text-4xl">
              Jual undangan dengan <span className="font-script text-primary">nama usaha Anda</span>
            </h1>
            <p className="text-muted mt-2 text-sm leading-relaxed">
              Untuk wedding organizer, MUA, fotografer, dan percetakan. Anda mengatur harga ke
              klien; platform menyiapkan undangan, tautan tamu, dan laporan.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <a
                href={waLinkFor('Halo, saya ingin bergabung sebagai vendor undangan digital.')}
                target="_blank"
                rel="noreferrer"
                data-testid="vendor-cta"
                className="inline-flex min-h-11 items-center rounded-2xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Ajukan kerja sama
              </a>
              <Link
                href="#kalkulator"
                className="inline-flex min-h-11 items-center rounded-2xl border border-black/10 bg-white px-5 py-2.5 text-sm font-semibold"
              >
                Hitung keuntungan
              </Link>
              <SoonBadge label="Pendaftaran bertahap" />
            </div>
            {cheapest ? (
              <p className="text-muted mt-2 text-xs">
                Modal mulai {formatRupiah(cheapest.price)} per undangan (paket {cheapest.name}).
              </p>
            ) : null}
          </div>
        </section>

        <section aria-labelledby="untung-title" className="px-4 py-6 sm:px-6">
          <div className="mx-auto w-full max-w-5xl">
            <h2 id="untung-title" className="font-display text-2xl">
              Yang Anda dapat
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

        <section aria-labelledby="level-title" className="px-4 py-6 sm:px-6">
          <div className="mx-auto grid w-full max-w-5xl gap-4 sm:grid-cols-2">
            <div>
              <h2 id="level-title" className="font-display text-2xl">
                Level &amp; diskon modal
              </h2>
              <p className="text-muted mt-1 text-xs">
                Dibaca dari konfigurasi program yang dikelola admin (dapat berubah sewaktu-waktu).
              </p>
              <div className="mt-2 overflow-x-auto rounded-2xl border border-black/5 bg-white">
                <table className="w-full text-[0.72rem]">
                  <thead>
                    <tr className="bg-black/[0.03] text-left">
                      <th className="px-3 py-2 font-semibold">Level</th>
                      <th className="px-2 py-2 font-semibold">Undangan aktif</th>
                      <th className="px-2 py-2 text-right font-semibold">Diskon</th>
                    </tr>
                  </thead>
                  <tbody>
                    {levels.map((level) => (
                      <tr key={level.level} className="border-t border-black/[0.04]">
                        <td className="px-3 py-1.5 font-medium">{level.label}</td>
                        <td className="px-2 py-1.5">{level.minActive}+</td>
                        <td className="px-2 py-1.5 text-right">{level.discountPct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <h2 className="font-display text-2xl">Poin reward</h2>
              <p className="text-muted mt-1 text-xs">
                Poin dihitung dari nilai aktivasi dan bisa memotong tagihan berikutnya (1 poin =
                Rp1).
              </p>
              <ul className="mt-2 space-y-1.5">
                {tiers.map((tier) => (
                  <li
                    key={tier.tier}
                    className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-[0.72rem] ring-1 ring-black/5"
                  >
                    <span className="font-medium">{tier.label}</span>
                    <span className="text-muted">
                      bulan ke-{tier.minMonths + 1} · {tier.rewardPct}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="kalkulator" aria-labelledby="kalkulator-title" className="px-4 py-6 sm:px-6">
          <div className="mx-auto w-full max-w-5xl">
            <h2 id="kalkulator-title" className="font-display text-2xl">
              Kalkulator keuntungan
            </h2>
            <p className="text-muted mt-1 mb-3 text-xs">
              Modal = harga paket − diskon level + biaya admin (bila pembayaran online). Harga jual
              Anda tentukan sendiri.
            </p>
            <ProfitCalculator
              plans={ordered}
              adminFee={PAYMENT_SETTINGS.adminFee}
              levels={levels}
              tiers={tiers}
            />
          </div>
        </section>

        <FaqAccordion id="faq-vendor" items={FAQ} title="Pertanyaan calon vendor" />
      </main>
      <SiteFooter />
    </>
  );
}
