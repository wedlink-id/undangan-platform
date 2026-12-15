'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { restoreVersionAction, saveVersionAction } from '@/features/invitations/version-actions';
import { getTranslator } from '@/lib/i18n';
import { VERSION_LIMIT } from '@/lib/invitations/versions';
import type { InvitationVersionDTO } from '@/types/dto';

const t = getTranslator('id');

const KIND_LABEL_KEY = {
  activation: 'dash.versions.kindActivation',
  manual: 'dash.versions.kindManual',
  restore: 'dash.versions.kindRestore',
} as const;

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

/**
 * Riwayat versi sederhana (Fase 13C, docs/15 §5): simpan cuplikan isi/desain
 * kapan saja, lihat daftar (maks 20 per undangan), dan pulihkan dengan
 * konfirmasi. Data tamu tidak tersentuh.
 */
export function VersionHistory({
  invitationId,
  versions,
}: {
  invitationId: string;
  versions: InvitationVersionDTO[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [label, setLabel] = useState('');
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const save = (): void => {
    startTransition(async () => {
      const result = await saveVersionAction({ invitationId, label: label.trim() || undefined });
      setNotice({
        tone: result.status === 'success' ? 'ok' : 'error',
        text:
          result.status === 'success'
            ? t('dash.versions.saved')
            : (result.message ?? t('dash.versions.failedSave')),
      });
      if (result.status === 'success') setLabel('');
      router.refresh();
    });
  };

  const restore = (version: InvitationVersionDTO): void => {
    const ok = window.confirm(
      t('dash.versions.confirm', { label: version.label, date: formatDate(version.createdAt) }),
    );
    if (!ok) return;
    startTransition(async () => {
      const result = await restoreVersionAction({ invitationId, versionId: version.id });
      setNotice({
        tone: result.status === 'success' ? 'ok' : 'error',
        text:
          result.status === 'success'
            ? t('dash.versions.restored')
            : (result.message ?? t('dash.versions.failedRestore')),
      });
      router.refresh();
    });
  };

  return (
    <section
      className="rounded-card space-y-3 border border-black/5 bg-white p-4 shadow-sm"
      data-testid="version-history"
      aria-labelledby="version-history-title"
    >
      <div>
        <h2 id="version-history-title" className="text-sm font-semibold">
          {t('dash.versions.title')}
        </h2>
        <p className="text-muted text-[0.7rem]">{t('dash.versions.hint')}</p>
        <p className="text-muted mt-1 text-[0.65rem]">
          {t('dash.versions.limit', { count: VERSION_LIMIT })}
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="version-label">
          {t('dash.versions.labelAria')}
        </label>
        <input
          id="version-label"
          value={label}
          maxLength={80}
          onChange={(event) => setLabel(event.target.value)}
          placeholder={t('dash.versions.labelPlaceholder')}
          data-testid="version-label"
          className="min-h-11 w-full rounded-xl border border-black/10 px-3 text-sm"
        />
        <button
          type="button"
          onClick={save}
          disabled={pending}
          data-testid="version-save"
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 text-xs font-semibold text-white disabled:opacity-50"
        >
          {pending ? t('dash.versions.saving') : t('dash.versions.save')}
        </button>
      </div>

      {notice ? (
        <p
          role="status"
          data-testid="version-notice"
          className={
            'rounded-xl px-3 py-2 text-[0.72rem] ' +
            (notice.tone === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700')
          }
        >
          {notice.text}
        </p>
      ) : null}

      {versions.length === 0 ? (
        <p className="text-muted text-[0.72rem]" data-testid="version-empty">
          {t('dash.versions.empty')}
        </p>
      ) : (
        <ul className="space-y-1.5">
          {versions.map((version) => (
            <li
              key={version.id}
              data-testid="version-row"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/5 bg-black/[0.02] px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">{version.label}</p>
                <p className="text-muted text-[0.65rem]">
                  {t(KIND_LABEL_KEY[version.kind])} · {formatDate(version.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => restore(version)}
                disabled={pending}
                data-testid="version-restore"
                className="inline-flex min-h-11 items-center rounded-xl border border-black/10 bg-white px-3 text-[0.7rem] font-medium disabled:opacity-50"
              >
                {t('dash.versions.restore')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
