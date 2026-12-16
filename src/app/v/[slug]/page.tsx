import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getRepositories } from '@/lib/repositories';
import { buildCatalogThemes } from '@/lib/catalog/data';
import { formatRupiah } from '@/lib/payments/pricing';
import { instagramHref, waHref } from '@/lib/vendor/format';

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const vendor = await getRepositories().vendors.getBySlug(slug);
  if (!vendor) return { title: 'Vendor tidak ditemukan' };
  return {
    title: `${vendor.businessName} — vendor undangan digital`,
    description:
      vendor.welcomeText ||
      `${vendor.businessName}: vendor undangan pernikahan digital. Pilih tema, pesan langsung ke vendor.`,
    alternates: { canonical: `/v/${vendor.slug}` },
    robots: { index: true, follow: true },
  };
}

/**
 * Etalase publik vendor (docs/17 §2). Menampilkan tema yang dijual beserta harga
 * jual vendor; bila vendor belum mengatur harga, tampil harga platform sebagai
 * acuan — bukan janji harga vendor.
 */
export default async function VendorStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const repositories = getRepositories();
  const vendor = await repositories.vendors.getBySlug(slug);
  if (!vendor) notFound();

  const [prices, themeRecords] = await Promise.all([
    repositories.vendors.listPrices({ id: vendor.id, role: 'reseller' }).catch(() => []),
    repositories.themes.listPublished().catch(() => []),
  ]);
  const themes = buildCatalogThemes(themeRecords);

  const showcase = themes.slice(0, 6);
  const wa = waHref(vendor.whatsapp, `Halo ${vendor.businessName}, saya ingin pesan undangan.`);
  const ig = instagramHref(vendor.instagram);

  return (
    <div className="min-h-dvh bg-[#faf7f8]">
      <header className="border-b border-black/5 bg-white">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="text-sm font-semibold">
            Undangan Digital
          </Link>
          <nav className="flex gap-3 text-xs">
            <Link href="/design" className="text-ink/70">
              Katalog tema
            </Link>
            <Link href="/mitra" className="text-ink/70">
              Jadi vendor
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
        <section className="rounded-card flex flex-wrap items-center gap-4 border border-black/5 bg-white p-5 shadow-sm">
          {vendor.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={vendor.logoUrl}
              alt={`Logo ${vendor.businessName}`}
              className="h-16 w-16 rounded-xl object-cover"
              data-testid="vendor-storefront-logo"
            />
          ) : (
            <div className="font-display grid h-16 w-16 place-items-center rounded-xl bg-[#f6f1f3] text-xl">
              {vendor.businessName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl" data-testid="vendor-storefront-name">
              {vendor.businessName}
            </h1>
            <p className="text-muted text-xs">Vendor undangan digital · level {vendor.level}</p>
            <p className="mt-1 text-sm">{vendor.welcomeText || 'Siap membantu undangan Anda.'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {wa ? (
              <a
                href={wa}
                target="_blank"
                rel="noreferrer noopener"
                data-testid="vendor-storefront-wa"
                className="inline-flex min-h-11 items-center rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 text-xs font-semibold text-white"
              >
                Hubungi via WhatsApp
              </a>
            ) : null}
            {ig ? (
              <a
                href={ig}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex min-h-11 items-center rounded-xl border border-black/10 px-4 text-xs font-semibold"
              >
                Instagram
              </a>
            ) : null}
          </div>
        </section>

        <section className="mt-4">
          <h2 className="text-sm font-semibold">Tema yang tersedia</h2>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {showcase.map((theme) => {
              const price = prices.find((item) => item.plan === theme.tier);
              return (
                <li key={theme.slug} className="rounded-2xl bg-white p-3 shadow-sm">
                  <p className="text-sm font-semibold">{theme.name}</p>
                  <p className="text-muted text-[0.68rem]">{theme.category.join(' · ')}</p>
                  <p className="mt-1 text-xs">
                    {price ? (
                      <>
                        Mulai <strong>{formatRupiah(price.sellPrice)}</strong>
                      </>
                    ) : (
                      <span className="text-muted">Harga menyusul</span>
                    )}
                  </p>
                  <Link
                    href={`/design/${theme.slug}`}
                    className="text-primary mt-1 inline-block text-[0.68rem] font-semibold underline"
                  >
                    Lihat tema
                  </Link>
                </li>
              );
            })}
          </ul>
          {showcase.length === 0 ? (
            <p className="text-muted mt-2 text-xs">Belum ada tema tayang.</p>
          ) : null}
        </section>

        <p className="text-muted mt-6 text-center text-[0.68rem]">
          Undangan dibuat oleh vendor ini. Platform menyediakan tema, hosting, dan data tamu.
        </p>
      </main>
    </div>
  );
}
