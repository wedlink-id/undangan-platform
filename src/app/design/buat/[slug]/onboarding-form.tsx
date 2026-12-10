'use client';

import { useActionState } from 'react';
import { startOnboardingAction, type OnboardingState } from '@/features/onboarding/actions';
import { TurnstileWidget } from '@/components/forms/TurnstileWidget';

const INITIAL: OnboardingState = { status: 'idle' };

/**
 * Form onboarding tanpa kata sandi (Fase 25B, docs/21 §3).
 * Tanpa field kata sandi: akun dibuat tanpa sandi dan pengguna langsung masuk;
 * email dipakai untuk pemulihan lewat magic link.
 */
export function OnboardingForm({
  themeSlug,
  themeName,
  optionsParam = '',
  defaultCoupleName = '',
  turnstileSiteKey = null,
}: {
  themeSlug: string;
  themeName: string;
  /** Pilihan "Atur tampilan" dari halaman demo (`?opsi=`). */
  optionsParam?: string;
  /** Nama dari demo hero (Fase 26A) — mengisi field otomatis. */
  defaultCoupleName?: string;
  /** Site key Turnstile; null bila captcha tidak dikonfigurasi. */
  turnstileSiteKey?: string | null;
}) {
  const [state, action, pending] = useActionState(startOnboardingAction, INITIAL);
  const errors = state.fieldErrors ?? {};

  if (state.status === 'sent') {
    return (
      <div
        className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
        data-testid="onboarding-sent"
        role="status"
      >
        {state.message}
      </div>
    );
  }

  return (
    <form action={action} className="space-y-3" data-testid="onboarding-form" noValidate>
      <input type="hidden" name="themeSlug" value={themeSlug} />
      <input type="hidden" name="opsi" value={optionsParam} />

      {/* Honeypot: tidak terlihat manusia, harus tetap kosong. */}
      <div className="absolute left-[-9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor="onboarding-company">Perusahaan</label>
        <input id="onboarding-company" name="company" tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <label htmlFor="onboarding-name" className="text-xs font-semibold">
          Nama kalian
        </label>
        <input
          id="onboarding-name"
          name="coupleName"
          type="text"
          required
          autoComplete="name"
          defaultValue={defaultCoupleName}
          placeholder="Laras & Bima"
          aria-invalid={Boolean(errors.coupleName)}
          aria-describedby={errors.coupleName ? 'onboarding-name-error' : undefined}
          className="mt-1 min-h-11 w-full rounded-xl border border-black/15 bg-white px-3 text-sm"
        />
        {errors.coupleName ? (
          <p id="onboarding-name-error" className="mt-1 text-xs text-red-700">
            {errors.coupleName}
          </p>
        ) : (
          <p className="text-muted mt-1 text-[0.68rem]">
            Tema {themeName} langsung terpasang. Nama bisa diubah kapan saja.
          </p>
        )}
      </div>

      <div>
        <label htmlFor="onboarding-email" className="text-xs font-semibold">
          Email
        </label>
        <input
          id="onboarding-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="nama@email.com"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'onboarding-email-error' : 'onboarding-email-hint'}
          className="mt-1 min-h-11 w-full rounded-xl border border-black/15 bg-white px-3 text-sm"
        />
        {errors.email ? (
          <p id="onboarding-email-error" className="mt-1 text-xs text-red-700">
            {errors.email}
          </p>
        ) : (
          <p id="onboarding-email-hint" className="text-muted mt-1 text-[0.68rem]">
            Tanpa kata sandi. Kami kirim tautan masuk untuk pemulihan.
          </p>
        )}
      </div>

      <div>
        <label htmlFor="onboarding-date" className="text-xs font-semibold">
          Tanggal acara <span className="text-muted font-normal">(opsional)</span>
        </label>
        <input
          id="onboarding-date"
          name="date"
          type="date"
          className="mt-1 min-h-11 w-full rounded-xl border border-black/15 bg-white px-3 text-sm"
        />
      </div>

      <TurnstileWidget siteKey={turnstileSiteKey} />

      {state.status === 'error' && state.message ? (
        <p className="text-xs font-medium text-red-700" data-testid="onboarding-error" role="alert">
          {state.message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        data-testid="onboarding-submit"
        className="min-h-12 w-full rounded-2xl bg-[#e11d48] px-5 text-sm font-semibold text-white disabled:opacity-60"
      >
        {pending ? 'Menyiapkan undangan…' : 'Buat undangan gratis 3 hari'}
      </button>

      <p className="text-muted text-center text-[0.68rem]">
        Dengan melanjutkan, undangan dibuat dengan status trial 3 hari. Bisa diaktifkan kapan saja.
      </p>
    </form>
  );
}
