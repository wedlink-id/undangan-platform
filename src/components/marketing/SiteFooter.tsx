import Link from 'next/link';
import { BRAND_NAME, SOCIAL_LINKS } from '@/lib/brand';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');

const COLUMNS = [
  {
    id: 'produk',
    title: t('site.footer.productTitle'),
    links: [
      { href: '/design', label: t('site.footer.productDesign') },
      { href: '/pricelist', label: t('site.footer.productPricing') },
      { href: '/buku-tamu-digital', label: t('site.footer.productGuestbook') },
      { href: '/reveal-date', label: t('site.footer.productReveal') },
    ],
  },
  {
    id: 'bantuan',
    title: t('site.footer.helpTitle'),
    links: [
      { href: '/#faq', label: t('site.footer.helpFaq') },
      { href: '/kontak', label: t('site.footer.helpContact') },
      { href: '/syarat', label: t('site.footer.helpTerms') },
      { href: '/privasi', label: t('site.footer.helpPrivacy') },
    ],
  },
  {
    id: 'lainnya',
    title: t('site.footer.otherTitle'),
    links: [
      { href: '/vendor', label: t('site.footer.otherVendor') },
      { href: '/portofolio', label: t('site.footer.otherPortfolio') },
      { href: '/testimoni', label: t('site.footer.otherTestimoni') },
      { href: '/design?tab=acara-lain', label: t('site.footer.otherEvents') },
    ],
  },
] as const;

/**
 * Footer lengkap (docs/14 §2.14): produk, bantuan, lainnya, sosial, legal.
 * Tautan yang fiturnya belum dibangun ditandai "segera" alih-alih tautan mati.
 */
export function SiteFooter() {
  return (
    <footer data-testid="site-footer" className="mt-16 border-t border-black/5 bg-white/70">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.3fr_repeat(3,1fr)]">
        <div>
          <p className="font-display text-lg font-semibold">{BRAND_NAME}</p>
          <p className="text-muted mt-2 max-w-xs text-xs leading-relaxed">
            Undangan pernikahan digital dengan tema beranimasi, tautan pribadi per tamu, dan buku
            tamu hari H.
          </p>
          {SOCIAL_LINKS.length > 0 ? (
            <div className="mt-4">
              <p className="text-muted text-[0.6rem] font-semibold tracking-[0.18em] uppercase">
                {t('site.footer.socialTitle')}
              </p>
              <ul className="mt-1.5 flex flex-wrap gap-2">
                {SOCIAL_LINKS.map((item) => (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer me"
                      className="inline-flex min-h-6 items-center rounded-full border border-black/10 px-2.5 py-1 text-[0.7rem]"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        {COLUMNS.map((column) => (
          <nav key={column.id} aria-labelledby={`footer-${column.id}`}>
            <h2
              id={`footer-${column.id}`}
              className="text-[0.6rem] font-semibold tracking-[0.18em] uppercase"
            >
              {column.title}
            </h2>
            <ul className="mt-2 space-y-1.5">
              {column.links.map((link) => (
                <li key={`${link.href}-${link.label}`} className="flex items-center gap-1.5">
                  <Link
                    href={link.href}
                    className="text-muted hover:text-ink inline-flex min-h-6 items-center py-0.5 text-xs"
                  >
                    {link.label}
                  </Link>
                  {'soon' in link && link.soon ? (
                    <span className="text-muted rounded-full bg-black/[0.05] px-1.5 py-0.5 text-[0.5rem] tracking-wide uppercase">
                      {t('site.nav.soon')}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-black/5">
        <div className="text-muted mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-[0.68rem] sm:px-6">
          <p>
            © {new Date().getFullYear()} {BRAND_NAME}. {t('site.footer.rights')}
          </p>
          <p>{t('site.footer.legalNote')}</p>
        </div>
      </div>
    </footer>
  );
}
