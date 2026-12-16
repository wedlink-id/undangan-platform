'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Labeled, TextInput } from '@/components/editor/fields';
import {
  addDomainAction,
  checkDomainAction,
  removeDomainAction,
  type DomainActionResult,
} from '@/features/invitations/domain-actions';
import { getTranslator } from '@/lib/i18n';
import { DNS_RECORDS } from '@/lib/domains/validate';
import type { DomainStatus } from '@/types/dto';

const t = getTranslator('id');

const STATUS_LABEL: Record<DomainStatus, string> = {
  none: 'Belum ada domain',
  pending: 'Menunggu DNS',
  verified: 'DNS terverifikasi — SSL sedang diterbitkan',
  active: 'SSL aktif — domain siap dipakai',
  failed: 'Gagal diverifikasi',
};

const STATUS_STYLE: Record<DomainStatus, string> = {
  none: 'bg-black/5 text-ink',
  pending: 'bg-amber-50 text-amber-800',
  verified: 'bg-sky-50 text-sky-800',
  active: 'bg-emerald-50 text-emerald-700',
  failed: 'bg-red-50 text-red-700',
};

/**
 * Ekstra → Custom domain (docs/11 §3, docs/15 §6).
 *
 * Semua keputusan penting ada di server (`domain-actions`): gating paket,
 * validasi domain, dan pemanggilan penyedia. Komponen ini hanya menampilkan
 * status, instruksi DNS yang bisa disalin, serta tombol Cek ulang dan Hapus.
 */
export function DomainForm({
  invitationId,
  domain,
  status,
  checkedAt,
  error,
  allowed,
  planLabel,
  publicPath,
}: {
  invitationId: string;
  domain: string | null;
  status: DomainStatus;
  checkedAt: string | null;
  error: string | null;
  allowed: boolean;
  planLabel: string;
  publicPath: string;
}) {
  const router = useRouter();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState<'save' | 'check' | 'remove' | null>(null);
  const [result, setResult] = useState<DomainActionResult | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  if (!allowed) {
    return (
      <div className="space-y-3" data-testid="domain-locked">
        <div className="rounded-card border border-black/5 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold">Domain sendiri</h2>
          <p className="text-muted mt-1 text-xs">
            Pasang domain milik Anda (mis. undangan-namakami.com) agar tamu membuka undangan dari
            alamat itu. Tersedia sebagai add-on berbayar di paket Premium dan termasuk di paket
            Luxury.
          </p>
          <p className="text-muted mt-2 text-[0.7rem]">
            {t('dash.domain.yourPlan')} <strong>{planLabel}</strong>.
          </p>
        </div>
      </div>
    );
  }

  const run = async (
    kind: 'save' | 'check' | 'remove',
    action: () => Promise<DomainActionResult>,
  ): Promise<void> => {
    setBusy(kind);
    setResult(null);
    const response = await action();
    setResult(response);
    setBusy(null);
    if (
      response.status === 'saved' ||
      response.status === 'checked' ||
      response.status === 'removed'
    ) {
      router.refresh();
    }
    if (response.status === 'removed') setInput('');
  };

  const copy = async (label: string, value: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  };

  const currentStatus = result?.domainStatus ? (result.domainStatus as DomainStatus) : status;

  return (
    <div className="space-y-3" data-testid="domain-form">
      <div className="rounded-card border border-black/5 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Domain sendiri</h2>
            <p className="text-muted mt-1 text-xs">
              Tamu membuka undangan dari domain Anda. Undangan tetap bisa dibuka lewat domain utama
              kapan pun, juga saat domain belum aktif.
            </p>
          </div>
          <span
            data-testid="domain-status"
            data-status={currentStatus}
            className={`rounded-full px-2.5 py-1 text-[0.68rem] font-semibold ${STATUS_STYLE[currentStatus]}`}
          >
            {STATUS_LABEL[currentStatus]}
          </span>
        </div>

        {domain ? (
          <div className="mt-3 space-y-2">
            <p className="text-xs">
              Domain terpasang: <strong data-testid="domain-current">{domain}</strong>
            </p>
            <p className="text-muted text-[0.68rem]">
              {t('dash.domain.open')}{' '}
              <code className="break-all">
                https://{domain}
                {publicPath}
              </code>
            </p>
            <p className="text-muted text-[0.68rem]">
              Cadangan: <code className="break-all">{publicPath}</code> (domain utama)
            </p>
            {checkedAt ? (
              <p className="text-muted text-[0.68rem]">
                Terakhir dicek: {new Date(checkedAt).toLocaleString('id-ID')}
              </p>
            ) : null}
            {error ? (
              <p className="text-[0.68rem] text-red-600" role="alert" data-testid="domain-error">
                {error}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            <Labeled label="Domain Anda" htmlFor="domain-input" hint="Tanpa http:// atau https://">
              <TextInput
                id="domain-input"
                data-testid="domain-input"
                value={input}
                placeholder="undangan-namakami.com"
                autoComplete="off"
                onChange={(event) => setInput(event.currentTarget.value)}
              />
            </Labeled>
            <button
              type="button"
              data-testid="domain-save"
              disabled={busy !== null || input.trim() === ''}
              onClick={() =>
                void run('save', () => addDomainAction({ invitationId, domain: input.trim() }))
              }
              className="min-h-11 rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 text-xs font-semibold text-white disabled:opacity-50"
            >
              {busy === 'save' ? 'Menyimpan…' : 'Pasang domain'}
            </button>
          </div>
        )}

        {result?.message ? (
          <p
            role="status"
            data-testid="domain-message"
            data-state={result.status}
            className="mt-3 rounded-xl bg-black/[0.03] px-3 py-2 text-[0.7rem] leading-relaxed"
          >
            {result.message}
          </p>
        ) : null}
      </div>

      <div className="rounded-card border border-black/5 bg-white p-4 shadow-sm">
        <h3 className="text-xs font-semibold">Instruksi DNS</h3>
        <p className="text-muted mt-1 text-[0.7rem] leading-relaxed">
          {t('dash.domain.dnsHint')} <code>www</code>, {t('dash.domain.dnsHintA')} <code>www</code>{' '}
          {t('dash.domain.dnsHintCname')}
        </p>
        <ul className="mt-3 space-y-2" data-testid="dns-records">
          {[DNS_RECORDS.a, DNS_RECORDS.cname].map((record) => (
            <li
              key={record.type}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/5 bg-black/[0.02] px-3 py-2 text-[0.7rem]"
            >
              <span>
                <strong>{record.type}</strong> · nama <code>{record.name}</code> · nilai{' '}
                <code data-testid={`dns-value-${record.type.toLowerCase()}`}>{record.value}</code>
              </span>
              <button
                type="button"
                data-testid={`dns-copy-${record.type.toLowerCase()}`}
                onClick={() => void copy(record.type, record.value)}
                className="inline-flex min-h-11 items-center rounded-lg border border-black/10 bg-white px-3 text-[0.65rem] font-semibold"
              >
                {copied === record.type ? 'Disalin' : 'Salin'}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {domain ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="domain-check"
            disabled={busy !== null}
            onClick={() => void run('check', () => checkDomainAction({ invitationId }))}
            className="min-h-11 rounded-xl border border-black/10 bg-white px-4 text-xs font-semibold disabled:opacity-50"
          >
            {busy === 'check' ? 'Memeriksa…' : 'Cek ulang'}
          </button>
          <button
            type="button"
            data-testid="domain-remove"
            disabled={busy !== null}
            onClick={() => void run('remove', () => removeDomainAction({ invitationId }))}
            className="min-h-11 rounded-xl border border-red-200 bg-red-50 px-4 text-xs font-semibold text-red-700 disabled:opacity-50"
          >
            {busy === 'remove' ? 'Melepas…' : 'Hapus domain'}
          </button>
        </div>
      ) : null}
    </div>
  );
}
