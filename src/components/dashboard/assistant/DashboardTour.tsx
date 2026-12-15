'use client';

import { useCallback, useEffect, useState } from 'react';
import { Mascot } from '@/components/dashboard/assistant/Mascot';
import {
  TOUR_STEP_IDS,
  firstUnseenTourStep,
  markTourStepsSeen,
  parseTourState,
  serializeTourState,
  tourStorageKey,
  type TourStepId,
} from '@/lib/dashboard/tour';
import { getTranslator } from '@/lib/i18n';

/** Event global supaya halaman Bantuan bisa memulai ulang tur. */
export const TOUR_REPLAY_EVENT = 'ud:tour:replay';

/** Event status tur (detail: boolean) agar komponen lain bisa menyingkir. */
export const TOUR_VISIBILITY_EVENT = 'ud:tour:visible';

const t = getTranslator('id');

/**
 * Tur onboarding bertahap (Fase 13C, docs/15 §1).
 *
 * Balon dengan titik langkah, tombol Lanjut/Cukup, muncul sekali per fitur
 * (status per pengguna di localStorage), non-modal, dan bisa diulang dari
 * menu Bantuan. Menghormati reduced motion dan bisa ditutup dengan Esc.
 */
export function DashboardTour({
  userId,
  autoStart = true,
}: {
  userId: string;
  autoStart?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [seen, setSeen] = useState<TourStepId[]>([]);

  const persist = useCallback(
    (next: TourStepId[]) => {
      setSeen(next);
      try {
        window.localStorage.setItem(tourStorageKey(userId), serializeTourState(next));
      } catch {
        // localStorage diblokir (mode privat ketat): tur tetap bisa dipakai manual.
      }
    },
    [userId],
  );

  // Muat status per pengguna, lalu mulai dari langkah pertama yang belum dilihat.
  useEffect(() => {
    const state = parseTourState(safeRead(tourStorageKey(userId)));
    setSeen(state.seen);
    setStep(firstUnseenTourStep(state.seen));
    // Semua langkah sudah dilihat → tur tidak muncul lagi sampai diulang manual.
    if (autoStart && state.seen.length < TOUR_STEP_IDS.length) setOpen(true);
  }, [autoStart, userId]);

  useEffect(() => {
    const replay = (): void => {
      setStep(0);
      setOpen(true);
      // Mengulang tur berarti menampilkan semua langkah lagi.
      persist([]);
    };
    window.addEventListener(TOUR_REPLAY_EVENT, replay);
    return () => window.removeEventListener(TOUR_REPLAY_EVENT, replay);
  }, [persist]);

  const finish = useCallback((): void => {
    setOpen(false);
    persist(markTourStepsSeen(seen, [...TOUR_STEP_IDS]));
  }, [persist, seen]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, finish]);

  // Beri tahu asisten agar balon sapaan tidak menumpuk di atas tur.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(TOUR_VISIBILITY_EVENT, { detail: open }));
  }, [open]);

  if (!open) return null;

  const currentId = TOUR_STEP_IDS[step] ?? TOUR_STEP_IDS[0];
  const title = t(`dash.tour.steps.${currentId}.title` as never);
  const body = t(`dash.tour.steps.${currentId}.body` as never);
  const last = step >= TOUR_STEP_IDS.length - 1;

  const next = (): void => {
    persist(markTourStepsSeen(seen, [currentId]));
    if (!last) {
      setStep((value) => value + 1);
      return;
    }
    finish();
  };

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="tour-title"
      aria-describedby="tour-body"
      data-testid="dashboard-tour"
      className="pointer-events-none fixed bottom-24 left-3 z-50 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-black/10 bg-white p-4 shadow-xl transition-opacity motion-reduce:transition-none sm:bottom-6 sm:left-6"
    >
      <div className="flex items-start gap-3">
        <Mascot className="h-14 w-14 shrink-0" decorative />
        <div className="min-w-0">
          <p className="text-muted text-[0.6rem] font-semibold tracking-[0.14em] uppercase">
            {t('dash.tour.label', { current: step + 1, total: TOUR_STEP_IDS.length })}
          </p>
          <h2 id="tour-title" className="text-sm font-semibold" data-testid="tour-title">
            {title}
          </h2>
        </div>
      </div>
      <p
        id="tour-body"
        data-testid="tour-body"
        className="text-muted mt-2 text-[0.74rem] leading-relaxed"
      >
        {body}
      </p>

      {/* Titik langkah (dekoratif; posisi dibacakan lewat teks label di atas). */}
      <div className="mt-3 flex items-center gap-1.5" data-testid="tour-dots" aria-hidden="true">
        {TOUR_STEP_IDS.map((id, index) => (
          <span
            key={id}
            data-testid={`tour-dot-${index}`}
            data-active={index === step ? 'true' : undefined}
            className={
              'h-1.5 rounded-full transition-all motion-reduce:transition-none ' +
              (index === step ? 'bg-primary w-5' : 'w-1.5 bg-black/15')
            }
          />
        ))}
      </div>

      <div className="pointer-events-auto mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={next}
          data-testid={last ? 'tour-finish' : 'tour-next'}
          className="bg-primary min-h-11 rounded-xl px-4 text-xs font-semibold text-white"
        >
          {last ? t('dash.tour.finish') : t('dash.tour.next')}
        </button>
        <button
          type="button"
          onClick={finish}
          data-testid="tour-enough"
          className="min-h-11 rounded-xl border border-black/10 bg-white px-4 text-xs font-medium"
        >
          {t('dash.tour.enough')}
        </button>
        <button
          type="button"
          onClick={() => {
            persist([]);
            setStep(0);
          }}
          className="text-muted min-h-11 rounded-xl px-2 text-[0.7rem] underline-offset-4 hover:underline"
        >
          {t('dash.tour.restart')}
        </button>
      </div>
    </section>
  );
}

function safeRead(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
