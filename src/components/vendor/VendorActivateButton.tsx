'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  activateInvitationAsVendor,
  quoteVendorActivationAction,
} from '@/features/vendor/activation-actions';
import { formatRupiah } from '@/lib/payments/pricing';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');

/**
 * Tombol aktivasi dari sisi vendor (docs/17 §6): kuota → poin → sisa.
 * Nominal selalu dihitung server; tombol hanya menampilkan hasilnya.
 */
export function VendorActivateButton({ invitationId }: { invitationId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [needsPayment, setNeedsPayment] = useState(false);
  const [busy, setBusy] = useState(false);
  const [quote, setQuote] = useState<{
    modal: number;
    quotaValue: number;
    pointsUsed: number;
    remainder: number;
  } | null>(null);

  const preview = async (): Promise<void> => {
    setBusy(true);
    const result = await quoteVendorActivationAction({ invitationId });
    if (result.status === 'ok' && result.quote) {
      setQuote({
        modal: result.quote.modal,
        quotaValue: result.quote.quotaValue,
        pointsUsed: result.quote.pointsUsed,
        remainder: result.quote.remainder,
      });
      setMessage(null);
    } else {
      setMessage(result.message ?? 'Tidak bisa menghitung tagihan.');
    }
    setBusy(false);
  };

  const activate = async (): Promise<void> => {
    setBusy(true);
    const result = await activateInvitationAsVendor({ invitationId, paymentMode: 'manual' });
    setMessage(result.message ?? null);
    setNeedsPayment(result.status === 'needs_payment');
    setBusy(false);
    if (result.status === 'ok' || result.status === 'needs_payment') {
      setQuote(null);
      router.refresh();
    }
  };

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      data-testid={`vendor-activate-${invitationId}`}
    >
      <button
        type="button"
        data-testid={`vendor-quote-${invitationId}`}
        onClick={() => void preview()}
        disabled={busy}
        className="text-muted inline-flex min-h-11 items-center text-[0.68rem] underline disabled:opacity-50"
      >
        Hitung modal
      </button>
      {quote ? (
        <>
          <span
            className="text-muted text-[0.66rem]"
            data-testid={`vendor-quote-result-${invitationId}`}
          >
            Modal {formatRupiah(quote.modal)}
            {quote.quotaValue > 0 ? ` · kuota ${formatRupiah(quote.quotaValue)}` : ''}
            {quote.pointsUsed > 0 ? ` · poin ${formatRupiah(quote.pointsUsed)}` : ''} · sisa{' '}
            {formatRupiah(quote.remainder)}
          </span>
          <button
            type="button"
            data-testid={`vendor-activate-go-${invitationId}`}
            onClick={() => void activate()}
            disabled={busy}
            className="bg-ink inline-flex min-h-11 items-center rounded-lg px-3 text-[0.66rem] font-semibold text-white disabled:opacity-50"
          >
            {quote.remainder === 0 ? 'Aktifkan dengan kuota/poin' : 'Buat tagihan sisa'}
          </button>
        </>
      ) : null}
      {message ? (
        <span role="status" className="text-muted text-[0.66rem]">
          {message}
        </span>
      ) : null}
      {needsPayment ? (
        <Link
          href={`/configuration/${invitationId}/activate`}
          data-testid={`vendor-pay-${invitationId}`}
          className="inline-flex min-h-11 items-center text-[0.66rem] font-semibold text-[#be123c] underline"
        >
          {t('vendor.payBill')}
        </Link>
      ) : null}
    </div>
  );
}
