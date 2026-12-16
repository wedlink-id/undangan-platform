import type { Metadata } from 'next';
import { buildCatalogThemes } from '@/lib/catalog/data';
import { topThemes } from '@/lib/catalog/rows';
import { BRAND_NAME, BRAND_TAGLINE } from '@/lib/brand';
import { FAQ } from '@/lib/marketing/copy';
import {
  toFeaturedTheme,
  toHeroMockup,
  toMarqueeItem,
  toShowcaseItem,
} from '@/lib/marketing/featured';
import { computeMarketingStats, statCaption, statItems } from '@/lib/marketing/stats';
import { listApprovedReviews } from '@/lib/reviews/store';
import { getRepositories } from '@/lib/repositories';
import { normalizeLevels, normalizeRewards } from '@/lib/vendor/config';
import { FaqAccordion } from '@/components/marketing/FaqAccordion';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { WhatsAppFab } from '@/components/marketing/WhatsAppFab';
import { BeyondSection } from '@/components/marketing/home/BeyondSection';
import { ClosingCta } from '@/components/marketing/home/ClosingCta';
import { DashboardSection } from '@/components/marketing/home/DashboardSection';
import { DistributeSection } from '@/components/marketing/home/DistributeSection';
import { FeaturedSection } from '@/components/marketing/home/FeaturedSection';
import { GuestbookSection } from '@/components/marketing/home/GuestbookSection';
import { HeroSection } from '@/components/marketing/home/HeroSection';
import { MarqueeSection } from '@/components/marketing/home/MarqueeSection';
import { PricingSection } from '@/components/marketing/home/PricingSection';
import { CostSection } from '@/components/marketing/home/CostSection';
import { ProcessSection } from '@/components/marketing/home/ProcessSection';
import { VendorTeaser } from '@/components/marketing/home/VendorTeaser';
import { ShowcaseSection } from '@/components/marketing/home/ShowcaseSection';
import { StatsSection } from '@/components/marketing/home/StatsSection';
import { TestimonialsSection } from '@/components/marketing/home/TestimonialsSection';
import { HERO } from '@/lib/marketing/copy';
import { demoPhotoPath } from '@/lib/demo/photos';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { faqJsonLd, marketingOgImage, organizationJsonLd } from '@/lib/seo/jsonld';

export const metadata: Metadata = {
  title: `${BRAND_NAME} — undangan pernikahan digital beranimasi`,
  description: BRAND_TAGLINE,
  alternates: { canonical: '/' },
  openGraph: {
    title: `${BRAND_NAME} — undangan pernikahan digital beranimasi`,
    description: BRAND_TAGLINE,
    type: 'website',
    images: [
      {
        url: marketingOgImage({
          title: 'Undangan pernikahan digital beranimasi',
          subtitle: BRAND_TAGLINE,
          kind: 'beranda',
        }),
        width: 1200,
        height: 630,
      },
    ],
  },
};

/**
 * Beranda marketing (docs/14 §2). Urutan section mengikuti dokumen; section
 * yang datanya belum ada (studio drag & drop, testimoni) tidak dirender agar
 * tidak ada janji atau angka palsu.
 */
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const repositories = getRepositories();
  const [records, plans, vendorLevels, vendorTiers] = await Promise.all([
    repositories.themes.listPublished(),
    repositories.plans.listActive(),
    repositories.vendors.getLevels().catch(() => normalizeLevels([])),
    repositories.vendors.getRewardTiers().catch(() => normalizeRewards([])),
  ]);

  const themes = buildCatalogThemes(records);
  const featured = topThemes(themes, 10);
  // Foto pasangan demo untuk lengkung pratinjau hero (docs/ASET-DEMO.md).
  const heroPhoto = demoPhotoPath('hero') ?? null;

  const stats = computeMarketingStats(themes, plans);
  const heroMockups = featured.slice(0, 4).map(toHeroMockup);
  const marquee = themes.slice(0, 12).map(toMarqueeItem);
  const showcase = featured.slice(0, 6).map(toShowcaseItem);
  const featuredThemes = featured.slice(0, 8).map(toFeaturedTheme);

  return (
    <>
      <JsonLdScript
        id="ld-org"
        data={organizationJsonLd({ name: BRAND_NAME, description: BRAND_TAGLINE })}
      />
      <JsonLdScript id="ld-faq" data={faqJsonLd(FAQ)} />
      <SiteHeader />

      <main id="konten">
        {/* 1. Hero + 3 pilar */}
        <HeroSection mockups={heroMockups} heroPhoto={heroPhoto} />

        {/* 2. Angka bukti sosial — hanya dari data nyata */}
        <StatsSection items={statItems(stats)} caption={statCaption(stats)} />

        {/* 3. Marquee portofolio/tema */}
        <MarqueeSection items={marquee} />

        {/* 4. Slider undangan (demo resmi, ditandai contoh) */}
        <ShowcaseSection items={showcase} />

        {/* 5. Katalog unggulan */}
        <FeaturedSection themes={featuredThemes} />

        {/* 6. Studio drag & drop: belum dibangun (P2) → tidak dirender. */}

        {/* 7. Sebar ke tamu */}
        <DistributeSection />

        {/* 8. Dasbor */}
        <DashboardSection />

        {/* 9. Buku tamu digital */}
        <GuestbookSection />

        {/* 10. Harga */}
        <PricingSection plans={plans} />

        {/* 10b. Kalkulator biaya pembeli — angka dari plans + konfigurasi */}
        <CostSection plans={plans} />

        {/* 10c. Proses 4 langkah + jaminan */}
        <ProcessSection />

        {/* 10d. Cuplikan untung vendor (contoh dari harga paket nyata) */}
        <VendorTeaser plans={plans} levels={vendorLevels} tiers={vendorTiers} />

        {/* 11. Testimoni: hanya bila ada ulasan nyata yang lolos moderasi */}
        <TestimonialsSection
          items={listApprovedReviews().map((review) => ({
            id: review.id,
            name: review.name,
            stars: review.stars,
            month: review.month,
            quote: review.quote,
          }))}
        />

        {/* 12. Lebih dari undangan */}
        <BeyondSection />

        {/* 13. FAQ */}
        <FaqAccordion items={FAQ} title="Pertanyaan yang sering muncul" lead={HERO.note} />

        {/* 14. CTA penutup */}
        <ClosingCta />
      </main>

      <SiteFooter />
      <WhatsAppFab />
    </>
  );
}
