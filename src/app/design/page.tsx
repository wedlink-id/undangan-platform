import type { Metadata } from 'next';
import Link from 'next/link';
import { DesignCatalog, type CatalogTheme } from '@/components/marketing/DesignCatalog';
import { THEME_MANIFESTS } from '@/themes/_core/registry';
import { DESIGN_CUSTOM_WA } from '@/lib/contact';

export const metadata: Metadata = {
  title: 'Katalog desain undangan',
  description:
    'Pilih desain undangan pernikahan digital dengan animasi lengkap: adat, floral, islami, minimalis, luxury, dan vintage.',
};

function toCatalogThemes(): CatalogTheme[] {
  return Object.values(THEME_MANIFESTS).map((manifest) => {
    const mockupOf = (id: string) =>
      manifest.mockups?.find((mockup) => mockup.colorwayId === id)?.images[0] ??
      manifest.previewImage;
    return {
      slug: manifest.slug,
      name: manifest.name,
      description: manifest.description,
      category: manifest.category,
      tier: manifest.tier,
      badges: manifest.badges ?? [],
      palette: manifest.palette,
      opening: manifest.opening,
      supports: manifest.supports,
      previewImage: manifest.previewImage,
      // Titik warna varian memakai mockup asli (docs/12 §2.7).
      variants: (manifest.colorways ?? []).map((colorway) => ({
        id: colorway.id,
        name: colorway.name,
        swatches: colorway.swatches,
        image: mockupOf(colorway.id),
      })),
    };
  });
}

export default function DesignCatalogPage() {
  const themes = toCatalogThemes();
  const featured = themes[1] ?? themes[0];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="font-script text-primary text-2xl">
          Undangan Digital
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/design" className="font-medium underline underline-offset-4">
            Desain
          </Link>
          <Link href="/pricelist" className="text-muted hover:text-ink">
            Harga
          </Link>
          <Link
            href="/configuration"
            className="rounded-full bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 py-2 text-xs font-semibold text-white"
          >
            Masuk dasbor
          </Link>
        </nav>
      </header>

      {featured ? (
        <section
          className="relative mt-5 overflow-hidden rounded-[32px] bg-[#1b1418] p-6 text-white sm:p-10"
          style={{
            backgroundImage: `linear-gradient(120deg, ${featured.palette[0] ?? '#e11d48'}d9 0%, ${
              featured.palette[1] ?? '#fb7185'
            }66 100%), url(${featured.previewImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <p className="text-[0.65rem] tracking-[0.3em] uppercase opacity-80">Tema unggulan</p>
          <h1 className="font-display mt-2 max-w-xl text-3xl leading-tight sm:text-4xl">
            {featured.name}
          </h1>
          <p className="mt-2 max-w-xl text-sm opacity-90">{featured.description}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={`/design/coba/${featured.slug}`}
              className="rounded-2xl bg-white px-5 py-2.5 text-sm font-semibold text-[#e11d48]"
            >
              Coba langsung
            </Link>
            <Link
              href="/pricelist"
              className="rounded-2xl bg-white/15 px-5 py-2.5 text-sm font-semibold"
            >
              Lihat paket
            </Link>
          </div>
        </section>
      ) : null}

      <section className="mt-8 space-y-3">
        <h2 className="font-display text-2xl">Semua desain</h2>
        <p className="text-muted max-w-2xl text-sm">
          Semua tema penuh animasi, mobile-first, dan bisa diganti kapan saja tanpa kehilangan
          konten. Filter berdasarkan kategori, paket, atau warna.
        </p>
        <DesignCatalog themes={themes} />
      </section>

      <section id="custom" className="mt-10 rounded-[28px] bg-[#f6f1f3] p-6">
        <h2 className="font-display text-xl">Ingin desain custom?</h2>
        <p className="text-muted mt-1 max-w-xl text-sm">
          Tim kami bisa membuat tema eksklusif sesuai adat, warna, dan cerita Anda — termasuk
          ilustrasi khusus, opening animasi, dan font pilihan.
        </p>
        <a
          href={DESIGN_CUSTOM_WA}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Konsultasi via WhatsApp
        </a>
      </section>
    </main>
  );
}
