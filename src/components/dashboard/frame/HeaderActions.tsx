'use client';

import { useState } from 'react';
import { Modal } from '@/components/marketing/Modal';
import { waLinkFor } from '@/lib/contact';
import { getTranslator } from '@/lib/i18n';
import type { PlanTier } from '@/types/dto';
import { planLabelOf } from '@/lib/dashboard/menu';

const t = getTranslator('id');

/**
 * Aksi header dashboard (docs/15 §1): Versi, Riwayat, dan Bagikan.
 * Semua isi berasal dari data undangan yang sebenarnya — tidak ada angka atau
 * riwayat versi yang dikarang; apa yang belum ada ditulis apa adanya.
 */
export function HeaderActions({
  publicUrl,
  coupleTitle,
  plan,
  createdAt,
  updatedAt,
  groupCount,
}: {
  publicUrl: string;
  coupleTitle: string;
  plan: PlanTier;
  createdAt: string;
  updatedAt: string;
  groupCount: number;
}) {
  const [open, setOpen] = useState<'version' | 'history' | 'share' | null>(null);
  const [copied, setCopied] = useState(false);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const shareNative = async (): Promise<void> => {
    if (typeof navigator.share !== 'function') {
      await copy();
      return;
    }
    try {
      await navigator.share({ title: coupleTitle, text: coupleTitle, url: publicUrl });
    } catch {
      // dibatalkan pengguna
    }
  };

  const formatDate = (value: string): string =>
    new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        data-testid="header-version"
        onClick={() => setOpen('version')}
        className="text-ink/75 inline-flex min-h-11 shrink-0 items-center rounded-full border border-black/10 bg-white px-2.5 text-[0.7rem] font-semibold"
      >
        {t('dash.header.version')}
        <span className="hidden sm:inline"> · {planLabelOf(plan)}</span>
      </button>
      <button
        type="button"
        data-testid="header-history"
        onClick={() => setOpen('history')}
        aria-label={t('dash.header.history')}
        className="text-ink/75 grid size-11 shrink-0 place-items-center rounded-full border border-black/10 bg-white text-[0.75rem]"
      >
        <span aria-hidden="true">🕘</span>
      </button>
      <button
        type="button"
        data-testid="header-share"
        onClick={() => setOpen('share')}
        className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 text-[0.7rem] font-semibold text-white"
      >
        {t('dash.header.share')}
      </button>

      <Modal
        open={open === 'version'}
        onClose={() => setOpen(null)}
        title={t('dash.header.versionTitle')}
        description={t('dash.header.versionHint')}
        testId="version-dialog"
      >
        <dl className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">Paket</dt>
            <dd className="font-semibold">{planLabelOf(plan)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">Grup tamu</dt>
            <dd className="font-semibold" data-testid="version-group-count">
              {groupCount}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">Versi berbeda per grup</dt>
            <dd className="font-semibold">{plan === 'luxury' ? 'Tersedia' : 'Perlu Luxury'}</dd>
          </div>
        </dl>
      </Modal>

      <Modal
        open={open === 'history'}
        onClose={() => setOpen(null)}
        title={t('dash.header.historyTitle')}
        testId="history-dialog"
      >
        <dl className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">{t('dash.header.historyCreated')}</dt>
            <dd className="font-semibold">{formatDate(createdAt)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">{t('dash.header.historyUpdated')}</dt>
            <dd className="font-semibold" data-testid="history-updated">
              {formatDate(updatedAt)}
            </dd>
          </div>
        </dl>
        <p className="text-muted mt-3 rounded-xl bg-black/[0.03] px-3 py-2 text-[0.68rem] leading-relaxed">
          {t('dash.header.historySoon')}
        </p>
      </Modal>

      <Modal
        open={open === 'share'}
        onClose={() => setOpen(null)}
        title={t('dash.header.shareTitle')}
        description={t('dash.header.shareHint')}
        testId="share-dialog"
      >
        <code className="block truncate rounded-xl bg-black/[0.04] px-3 py-2 text-[0.7rem]">
          {publicUrl}
        </code>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void copy()}
            data-testid="share-copy"
            className="inline-flex min-h-11 items-center rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 text-xs font-semibold text-white"
          >
            {copied ? t('dash.header.copied') : t('dash.header.copy')}
          </button>
          <a
            href={publicUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center rounded-xl border border-black/10 bg-white px-3 text-xs font-semibold"
          >
            {t('dash.header.open')}
          </a>
          <a
            href={waLinkFor(`Halo, ini tautan undangan kami: ${publicUrl}`)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center rounded-xl border border-black/10 bg-white px-3 text-xs font-semibold"
          >
            {t('dash.header.whatsapp')}
          </a>
          <button
            type="button"
            onClick={() => void shareNative()}
            className="inline-flex min-h-11 items-center rounded-xl border border-black/10 bg-white px-3 text-xs font-semibold"
          >
            {t('dash.header.shareNative')}
          </button>
        </div>
      </Modal>
    </div>
  );
}
