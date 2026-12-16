'use client';

import { useActionState } from 'react';
import {
  setPortfolioConsentAction,
  type PortfolioConsentResult,
} from '@/features/invitations/dashboard-actions';

/**
 * Izin portofolio (keputusan docs/ROADMAP §5.4 no. 4).
 *
 * Opt-in: kotak tidak pernah tercentang sendiri, teksnya menjelaskan apa yang
 * ditampilkan dan apa yang TIDAK ditampilkan, dan izin bisa dicabut kapan saja.
 */
export function PortfolioConsentToggle({
  invitationId,
  initialConsent,
}: {
  invitationId: string;
  initialConsent: boolean;
}) {
  const [state, action, pending] = useActionState(
    async (_previous: PortfolioConsentResult | null, formData: FormData) =>
      setPortfolioConsentAction({
        invitationId,
        consent: formData.get('consent') === 'on',
      }),
    null,
  );

  return (
    <div
      className="rounded-2xl border border-black/10 bg-white p-4"
      data-testid="portfolio-consent"
    >
      <p className="text-sm font-semibold">Tampilkan sebagai contoh</p>
      <p className="text-muted mt-1 text-xs">
        Izinkan undangan ini muncul di halaman tema sebagai contoh. Yang tampil hanya nama kalian,
        tanggal acara, dan sampul — bukan alamat, nomor HP, atau daftar tamu. Bisa dicabut kapan
        saja.
      </p>
      <form action={action} className="mt-3">
        <label className="flex min-h-11 items-center gap-2 text-xs">
          <input
            type="checkbox"
            name="consent"
            defaultChecked={initialConsent}
            data-testid="portfolio-consent-checkbox"
            className="mt-0.5 size-4"
          />
          <span>Boleh tampilkan undangan saya sebagai contoh di halaman tema</span>
        </label>
        <button
          type="submit"
          disabled={pending}
          data-testid="portfolio-consent-save"
          className="mt-3 min-h-11 rounded-xl border border-black/15 px-4 text-xs font-semibold disabled:opacity-60"
        >
          {pending ? 'Menyimpan…' : 'Simpan izin'}
        </button>
      </form>
      {state?.message ? (
        <p
          className={`mt-2 text-xs ${state.status === 'error' ? 'text-red-700' : 'text-emerald-700'}`}
          data-testid="portfolio-consent-message"
          role="status"
        >
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
