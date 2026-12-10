import type { Metadata } from 'next';
import Link from 'next/link';
import { FAQ, PRICING_SECTION } from '@/lib/marketing/copy';
import { PLAN_TIER_ORDER } from '@/lib/marketing/plan-matrix';
import { getRepositories } from '@/lib/repositories';
import { FaqAccordion } from '@/components/marketing/FaqAccordion';
import { PlanCards } from '@/components/marketing/PlanCards';
import { PlanComparison } from '@/components/marketing/PlanComparison';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { WhatsAppFab } from '@/components/marketing/WhatsAppFab';
import { Reveal } from '@/components/marketing/Reveal';
import { Eyebrow, SectionHeading, SoonBadge } from '@/components/marketing/ui';
import { getTranslator } from '@/lib/i18n';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { breadcrumbJsonLd, faqJsonLd, marketingOgImage, plansJsonLd } from '@/lib/seo/jsonld';
import { BRAND_NAME, BRAND_TAGLINE } from '@/lib/brand';

const t = getTranslator('id');

/**
 * Harga & fitur dibaca dari tabel `plans` setiap permintaan: data tidak boleh
 * basi, dan `next build` tidak boleh gagal hanya karena database belum bisa
 * dihubungi. Lihat catatan yang sama di `/design/kuis`.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Harga & paket undangan digital',
  description:
    'Empat paket undangan digital dengan harga per undangan, bukan langganan. Bandingkan fitur Basic, Premium, Eksklusif, dan Luxury, lalu buat undangan Anda.',
  alternates: { canonical: '/pricelist' },
  openGraph: {
    title: 'Harga & paket undangan digital',
    description:
      'Basic, Premium, Eksklusif, dan Luxury. Bandingkan fitur lengkap dan pilih paket sesuai jumlah tamu Anda.',
    type: 'website',
    images: [
      {
        url: marketingOgImage({
          title: 'Harga & paket undangan digital',
          subtitle: 'Sekali bayar per undangan, tanpa langganan',
          kind: 'harga',
        }),
        width: 1200,
        height: 630,
      },
    ],
  },
};

/** FAQ khusus halaman harga: menambahkan soal biaya & buku tamu. */
const PRICING_FAQ = [
  {
    question: 'Apakah ada biaya bulanan?',
    answer:
      'Tidak. Harga paket dibayar sekali per undangan. Biaya tambahan hanya muncul bila Anda memakai layanan pendamping seperti buku tamu digital atau sewa perangkat di hari acara.',
  },
  {
    question: 'Kapan undangan dianggap aktif?',
    answer:
      'Setelah pembayaran terverifikasi. Masa coba 3 hari dimulai saat undangan pertama dibuat, dan isi undangan tidak dihapus bila masa coba berakhir.',
  },
  ...FAQ,
] as const;

export default async function PricelistPage() {
  const plans = await getRepositories().plans.listActive();
  const ordered = [...plans].sort(
    (a, b) => PLAN_TIER_ORDER.indexOf(a.tier) - PLAN_TIER_ORDER.indexOf(b.tier),
  );

  return (
    <>
      <JsonLdScript
        id="ld-plans"
        data={plansJsonLd(ordered, {
          name: BRAND_NAME,
          description: `Paket undangan digital: ${BRAND_TAGLINE}`,
        })}
      />
      <JsonLdScript id="ld-pricelist-faq" data={faqJsonLd(PRICING_FAQ)} />
      <JsonLdScript
        id="ld-pricelist-breadcrumb"
        data={breadcrumbJsonLd([
          { name: 'Beranda', path: '/' },
          { name: 'Harga & paket', path: '/pricelist' },
        ])}
      />
      <SiteHeader />

      <main id="konten" className="pb-10">
        <section className="px-4 pt-8 pb-4 sm:px-6">
          <div className="mx-auto w-full max-w-3xl text-center">
            <Eyebrow>{t('site.pricing.eyebrow')}</Eyebrow>
            <h1 className="font-display mt-1.5 text-3xl leading-tight text-balance sm:text-4xl">
              Paket undangan <span className="font-script text-primary">digital</span>
            </h1>
            <p className="text-muted mx-auto mt-2 max-w-xl text-sm leading-relaxed">
              {t('site.pricing.lead')}
            </p>
          </div>
        </section>

        {/* Ringkasan 3 produk (docs/14 §3) */}
        <section aria-labelledby="produk-title" className="px-4 py-4 sm:px-6">
          <div className="mx-auto w-full max-w-6xl">
            <h2 id="produk-title" className="sr-only">
              {t('site.pricing.productsTitle')}
            </h2>
            <ul className="grid gap-2 sm:grid-cols-3" data-testid="products-grid">
              <li className="rounded-[22px] border border-black/5 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">
                    {t('site.pricing.products.invitationTitle')}
                  </p>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[0.5rem] font-semibold tracking-wide text-emerald-700 uppercase">
                    {t('site.pricing.products.available')}
                  </span>
                </div>
                <p className="text-muted mt-1 text-[0.7rem] leading-relaxed">
                  {t('site.pricing.products.invitationText')}
                </p>
              </li>
              <li id="buku-tamu" className="rounded-[22px] border border-black/5 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">
                    {t('site.pricing.products.guestbookTitle')}
                  </p>
                  <SoonBadge label={t('site.pricing.products.soon')} />
                </div>
                <p className="text-muted mt-1 text-[0.7rem] leading-relaxed">
                  {t('site.pricing.products.guestbookText')}
                </p>
                <p className="text-muted mt-2 text-[0.62rem]">
                  Tiga bentuk: Online, Device, dan All In — rincian harga menyusul saat fitur
                  dirilis.
                </p>
              </li>
              <li id="tambahan" className="rounded-[22px] border border-black/5 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{t('site.pricing.products.addonTitle')}</p>
                  <SoonBadge label={t('site.pricing.products.soon')} />
                </div>
                <p className="text-muted mt-1 text-[0.7rem] leading-relaxed">
                  {t('site.pricing.products.addonText')}
                </p>
                <p className="text-muted mt-2 text-[0.62rem]">
                  Perhitungan per jam dan per perangkat akan diumumkan bersama peluncuran buku tamu.
                </p>
              </li>
            </ul>
          </div>
        </section>

        {/* 4 paket undangan */}
        <section id="paket" aria-labelledby="paket-title" className="px-4 py-4 sm:px-6">
          <div className="mx-auto w-full max-w-6xl">
            <h2 id="paket-title" className="sr-only">
              {t('site.pricing.listLabel')}
            </h2>
            <Reveal>
              <PlanCards plans={ordered} />
            </Reveal>
            <p className="text-muted mt-2 text-center text-[0.66rem]">{PRICING_SECTION.footnote}</p>
          </div>
        </section>

        {/* Tabel perbandingan */}
        <section aria-labelledby="banding-title" className="px-4 py-6 sm:px-6">
          <div className="mx-auto w-full max-w-6xl">
            <Reveal>
              <SectionHeading
                id="banding-title"
                title={t('site.pricing.compareTitle')}
                lead={t('site.pricing.compareLead')}
              />
            </Reveal>
            <Reveal delay={60} className="mt-3">
              <PlanComparison tiers={PLAN_TIER_ORDER} />
            </Reveal>
          </div>
        </section>

        {/* Ketentuan */}
        <section id="ketentuan" aria-labelledby="ketentuan-title" className="px-4 py-6 sm:px-6">
          <div className="mx-auto w-full max-w-3xl rounded-[24px] bg-white/70 p-5 ring-1 ring-black/5">
            <h2 id="ketentuan-title" className="font-display text-lg">
              {t('site.pricing.termsTitle')}
            </h2>
            <ul className="text-muted mt-2 space-y-1.5 text-[0.74rem] leading-relaxed">
              {PRICING_SECTION.terms.map((term) => (
                <li key={term} className="flex gap-2">
                  <span aria-hidden="true">·</span>
                  {term}
                </li>
              ))}
              <li className="flex gap-2">
                <span aria-hidden="true">·</span>
                Undangan pribadi tidak diindeks mesin pencari; tautan hanya dibagikan oleh Anda.
              </li>
            </ul>
          </div>
        </section>

        <FaqAccordion id="faq" items={PRICING_FAQ} title={t('site.pricing.faqTitle')} />

        {/* CTA */}
        <section className="px-4 py-6 sm:px-6">
          <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-2 rounded-[26px] bg-white p-6 text-center ring-1 ring-black/5">
            <p className="font-display text-xl">Siap membuat undangan Anda hari ini?</p>
            <Link
              href="/configuration/new"
              data-testid="pricelist-cta"
              className="rounded-2xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-5 py-3 text-sm font-semibold text-white"
            >
              {t('site.pricing.cta')}
            </Link>
            <Link href="/design" className="text-muted text-xs underline underline-offset-4">
              atau lihat dulu semua desain
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
      <WhatsAppFab />
    </>
  );
}
