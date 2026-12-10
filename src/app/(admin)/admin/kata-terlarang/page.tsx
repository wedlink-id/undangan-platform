import type { Metadata } from 'next';
import { AdminBlockedWords } from '@/components/admin/AdminBlockedWords';
import { requireRole } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');

export const metadata: Metadata = { title: 'Kata terlarang · Admin', robots: { index: false } };

export default async function AdminWordsPage() {
  await requireRole(['super_admin']);
  const words = await (await getUserRepositories()).moderation.listWords();

  return (
    <div className="space-y-4">
      <header>
        <h2 className="font-display text-xl">{t('admin.words.heading')}</h2>
        <p className="text-muted text-xs">
          Ucapan tamu yang memuat kata di daftar ini ditahan saat dikirim. Pemeriksaan berjalan di
          server.
        </p>
      </header>
      <AdminBlockedWords words={words} />
    </div>
  );
}
