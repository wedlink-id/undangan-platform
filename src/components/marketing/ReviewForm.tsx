'use client';

import { useActionState, useState } from 'react';
import { submitReviewAction } from '@/features/reviews/actions';
import { INITIAL_REVIEW_STATE, type ReviewFormState } from '@/features/reviews/state';
import { Alert, Card } from '@/components/ui/card';

const STAR_LABELS = ['Sangat kurang', 'Kurang', 'Cukup', 'Puas', 'Sangat puas'];

/**
 * Form ulasan (docs/14 §4). Bintang dipilih lewat tombol radio asli agar bisa
 * dioperasikan keyboard dan pembaca layar.
 */
export function ReviewForm() {
  const [state, formAction, pending] = useActionState<ReviewFormState, FormData>(
    submitReviewAction,
    INITIAL_REVIEW_STATE,
  );
  const [stars, setStars] = useState(5);

  if (state.status === 'success') {
    return (
      <Card className="space-y-2" data-testid="review-success">
        <p className="text-sm font-semibold">Terima kasih atas ulasannya</p>
        <p className="text-muted text-xs">{state.message}</p>
        <p className="text-muted text-xs">
          Ulasan tidak langsung tayang: admin memeriksa dulu agar tidak ada spam atau data pribadi.
        </p>
      </Card>
    );
  }

  return (
    <Card data-testid="review-form">
      <form action={formAction} className="space-y-3" noValidate>
        <div className="space-y-1">
          <label htmlFor="review-name" className="text-xs font-semibold">
            Nama Anda
          </label>
          <input
            id="review-name"
            name="name"
            required
            maxLength={60}
            autoComplete="name"
            placeholder="Nama yang boleh ditampilkan"
            className="focus-visible:ring-primary/40 w-full rounded-xl border border-black/10 px-3 py-2 text-sm outline-none focus-visible:ring-2"
          />
          {state.fieldErrors?.name ? (
            <p className="text-xs text-red-600">{state.fieldErrors.name}</p>
          ) : null}
        </div>

        <fieldset className="space-y-1">
          <legend className="text-xs font-semibold">Penilaian</legend>
          <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label="Bintang">
            {[1, 2, 3, 4, 5].map((value) => (
              <label
                key={value}
                className="flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-lg border border-black/10 px-1 text-lg text-[#c9a24b] has-checked:bg-[#c9a24b]/10 has-checked:ring-1 has-checked:ring-[#c9a24b]"
                title={`${value} bintang — ${STAR_LABELS[value - 1]}`}
              >
                <input
                  type="radio"
                  name="stars"
                  value={value}
                  defaultChecked={value === 5}
                  onChange={() => setStars(value)}
                  className="sr-only"
                />
                <span aria-hidden="true">{value <= stars ? '★' : '☆'}</span>
                <span className="sr-only">
                  {value} bintang — {STAR_LABELS[value - 1]}
                </span>
              </label>
            ))}
            <span className="text-muted ml-1 text-[0.65rem]">{STAR_LABELS[stars - 1]}</span>
          </div>
          {state.fieldErrors?.stars ? (
            <p className="text-xs text-red-600">{state.fieldErrors.stars}</p>
          ) : null}
        </fieldset>

        <div className="space-y-1">
          <label htmlFor="review-quote" className="text-xs font-semibold">
            Ulasan
          </label>
          <textarea
            id="review-quote"
            name="quote"
            required
            rows={4}
            maxLength={600}
            placeholder="Apa yang memudahkan Anda saat memakai undangan ini?"
            className="focus-visible:ring-primary/40 w-full rounded-xl border border-black/10 px-3 py-2 text-sm outline-none focus-visible:ring-2"
          />
          {state.fieldErrors?.quote ? (
            <p className="text-xs text-red-600">{state.fieldErrors.quote}</p>
          ) : null}
        </div>

        <div className="space-y-1">
          <label htmlFor="review-code" className="text-xs font-semibold">
            Kode undangan <span className="text-muted font-normal">(opsional)</span>
          </label>
          <input
            id="review-code"
            name="invitationCode"
            maxLength={80}
            placeholder="mis. laras-bima"
            className="focus-visible:ring-primary/40 w-full rounded-xl border border-black/10 px-3 py-2 text-sm outline-none focus-visible:ring-2"
          />
        </div>

        {state.status === 'error' && state.message ? (
          <Alert tone="error">{state.message}</Alert>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          data-testid="review-submit"
          className="w-full rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? 'Mengirim…' : 'Kirim ulasan'}
        </button>
        <p className="text-muted text-[0.65rem]">
          Ulasan diperiksa admin sebelum tayang. Jangan tulis nomor telepon atau alamat lengkap.
        </p>
      </form>
    </Card>
  );
}
