'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Mascot } from '@/components/dashboard/assistant/Mascot';
import {
  TOUR_REPLAY_EVENT,
  TOUR_VISIBILITY_EVENT,
} from '@/components/dashboard/assistant/DashboardTour';
import {
  ASSISTANT_DEFAULT,
  assistantStorageKey,
  assistantTipsFor,
  parseAssistantState,
  serializeAssistantState,
  type AssistantState,
} from '@/lib/dashboard/assistant';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');

/**
 * Asisten bantuan pojok kanan bawah (Fase 13C, docs/15 §1).
 *
 * Maskot ORISINAL `Mascot` (amplop bersayap daun), balon sapaan sekali per akun,
 * tips sesuai menu aktif, dan tombol "Diam dulu" yang diingat per pengguna.
 */
export function DashboardAssistant({
  invitationId,
  userId,
  menuKey = '',
  formKey = '',
}: {
  invitationId: string;
  /** Akun yang sedang masuk; status "diam" & sapaan disimpan per akun. */
  userId: string;
  menuKey?: string;
  formKey?: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<AssistantState>(ASSISTANT_DEFAULT);
  const [hydrated, setHydrated] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  const persist = useCallback(
    (next: AssistantState) => {
      setState(next);
      try {
        window.localStorage.setItem(assistantStorageKey(userId), serializeAssistantState(next));
      } catch {
        // localStorage diblokir: perilaku cukup untuk sesi ini.
      }
    },
    [userId],
  );

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(assistantStorageKey(userId));
    } catch {
      raw = null;
    }
    setState(parseAssistantState(raw));
    setHydrated(true);
  }, [userId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Balon sapaan menyingkir selama tur onboarding masih terbuka.
  useEffect(() => {
    const onTour = (event: Event): void => {
      setTourOpen(Boolean((event as CustomEvent<boolean>).detail));
    };
    window.addEventListener(TOUR_VISIBILITY_EVENT, onTour);
    return () => window.removeEventListener(TOUR_VISIBILITY_EVENT, onTour);
  }, []);

  const tips = assistantTipsFor(menuKey, formKey, pathname);
  // Balon sapaan hanya di halaman Dasbor: di halaman lain balon bisa menutupi
  // tombol aksi di dekat pojok kanan bawah (mis. "Pulihkan" pada riwayat versi).
  const greetingVisible =
    hydrated &&
    !state.muted &&
    !state.greeted &&
    !open &&
    !tourOpen &&
    (menuKey === 'dashboard' || menuKey === '');

  const openTips = (): void => {
    setOpen(true);
    if (!state.greeted) persist({ ...state, greeted: true });
  };

  const mute = (): void => {
    setOpen(false);
    persist({ muted: true, greeted: true });
  };

  const unmute = (): void => {
    persist({ ...state, muted: false, greeted: true });
    setOpen(true);
  };

  const replayTour = (): void => {
    window.dispatchEvent(new Event(TOUR_REPLAY_EVENT));
    setOpen(false);
  };

  return (
    <div className="fixed right-3 bottom-[4.5rem] z-40 md:right-6 md:bottom-6">
      {/* Balon sapaan: sekali per akun, hilang setelah dibuka/didiamkan. */}
      {greetingVisible ? (
        <div
          data-testid="assistant-greeting"
          className="absolute right-0 bottom-16 w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border border-black/10 bg-white p-3 shadow-xl motion-safe:animate-[fadeIn_240ms_ease-out] motion-reduce:animate-none"
        >
          <p className="text-[0.72rem] leading-relaxed" data-testid="assistant-greeting-text">
            {t('dash.assistant.greeting')}
          </p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={openTips}
              data-testid="assistant-greeting-open"
              className="bg-primary min-h-11 rounded-xl px-3 text-[0.7rem] font-semibold text-white"
            >
              {t('dash.assistant.greetingOpen')}
            </button>
            <button
              type="button"
              onClick={() => persist({ muted: true, greeted: true })}
              data-testid="assistant-greeting-mute"
              className="min-h-11 rounded-xl border border-black/10 bg-white px-3 text-[0.68rem]"
            >
              {t('dash.assistant.mute')}
            </button>
          </div>
        </div>
      ) : null}

      {open ? (
        <section
          role="dialog"
          aria-modal="false"
          aria-labelledby="assistant-title"
          data-testid="assistant-panel"
          className="absolute right-0 bottom-16 z-50 max-h-[min(24rem,70vh)] w-[min(21rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-black/10 bg-white p-4 shadow-xl"
        >
          <div className="flex items-start gap-3">
            <Mascot className="h-12 w-12 shrink-0" decorative />
            <div>
              <h2 id="assistant-title" className="text-sm font-semibold">
                {t('dash.assistant.title')}
              </h2>
              <p className="text-muted text-[0.68rem]">{t('dash.assistant.subtitle')}</p>
            </div>
          </div>

          <ul className="mt-3 space-y-2">
            {tips.map((tip) => (
              <li key={tip} className="rounded-xl bg-black/[0.03] px-3 py-2">
                <p className="text-[0.72rem] font-semibold">
                  {t(`dash.assistant.tips.${tip}.title` as never)}
                </p>
                <p className="text-muted text-[0.68rem] leading-relaxed">
                  {t(`dash.assistant.tips.${tip}.body` as never)}
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={replayTour}
              data-testid="assistant-replay-tour"
              className="bg-primary min-h-11 rounded-xl px-3 text-[0.7rem] font-semibold text-white"
            >
              {t('dash.assistant.replayTour')}
            </button>
            <Link
              href={`/configuration/${invitationId}/help`}
              data-testid="assistant-help-link"
              className="inline-flex min-h-11 items-center rounded-xl border border-black/10 bg-white px-3 text-[0.7rem] font-medium"
            >
              {t('dash.assistant.helpLink')}
            </Link>
            <button
              type="button"
              onClick={mute}
              data-testid="assistant-mute"
              className="text-muted min-h-11 rounded-xl px-2 text-[0.68rem] underline-offset-4 hover:underline"
            >
              {t('dash.assistant.mute')}
            </button>
          </div>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => (state.muted ? unmute() : openTips())}
        aria-expanded={open}
        aria-label={state.muted ? t('dash.assistant.show') : t('dash.assistant.open')}
        data-testid="assistant-button"
        className="grid size-14 place-items-center rounded-full border border-black/5 bg-white shadow-[0_10px_30px_-12px_rgba(0,0,0,0.45)]"
      >
        <Mascot className={state.muted ? 'h-7 w-7 opacity-60' : 'h-10 w-10'} decorative />
      </button>
    </div>
  );
}
