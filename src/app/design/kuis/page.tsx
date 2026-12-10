import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { ThemeQuiz } from '@/components/catalog/ThemeQuiz';
import { buildCatalogThemes } from '@/lib/catalog/data';
import { getTranslator } from '@/lib/i18n';
import { getRepositories } from '@/lib/repositories';

const t = getTranslator('id');

/**
 * Dirender per permintaan: daftar tema berasal dari database. Kalau halaman ini
 * diprerender, gangguan jaringan ke Supabase saat `next build` menggagalkan
 * seluruh deploy — bukan hanya membuat satu halaman kosong.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Kuis pilih desain undangan — 3 pertanyaan',
  description:
    'Bingung memilih desain? Jawab tiga pertanyaan singkat tentang gaya, suasana, dan warna, lalu lihat tema undangan yang paling cocok dari katalog.',
  alternates: { canonical: '/design/kuis' },
  openGraph: {
    title: 'Kuis pilih desain undangan',
    description:
      'Tiga pertanyaan singkat tentang gaya, suasana, dan warna untuk menemukan tema undangan yang cocok.',
    type: 'website',
  },
};

export default async function ThemeQuizPage() {
  const records = await getRepositories().themes.listPublished();
  const themes = buildCatalogThemes(records);

  return (
    <>
      <SiteHeader />
      <main id="konten" className="mx-auto w-full max-w-3xl px-4 pt-6 pb-24 sm:px-6">
        <Link
          href="/design"
          className="text-muted text-xs underline underline-offset-4"
          data-testid="quiz-back-catalog"
        >
          ← {t('catalog.backToCatalog')}
        </Link>

        <section className="mt-3 max-w-2xl">
          <h1 className="font-display text-3xl leading-tight sm:text-4xl">
            {t('catalog.quizTitle')}{' '}
            <span className="font-script text-primary">{t('catalog.titleAccent')}</span>
          </h1>
          <p className="text-muted mt-2 text-sm">{t('catalog.quizIntro')}</p>
        </section>

        <div className="mt-6">
          <ThemeQuiz themes={themes} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
