'use client';

import { useEffect, useState } from 'react';
import { Mascot } from '@/components/dashboard/assistant/Mascot';

/** Event global supaya halaman Bantuan bisa memulai ulang tur. */
export const TOUR_REPLAY_EVENT = 'ud:tour:replay';

interface TourStep {
  title: string;
  body: string;
}

const STEPS: TourStep[] = [
  {
    title: 'Selamat datang di dasbor',
    body: 'Semua pengaturan undangan ada di sini. Tur singkat ini menunjukkan bagian penting; Anda bisa berhenti kapan saja dengan tombol Cukup.',
  },
  {
    title: 'Tampilan: tema, warna, dan urutan',
    body: 'Buka menu Tampilan untuk mengganti tema kapan saja. Isi undangan tetap tersimpan karena konten tidak menempel pada tema.',
  },
  {
    title: 'Konten: data mempelai, acara, dan cerita',
    body: 'Menu Konten untuk mengisi nama, tanggal, lokasi, galeri, dan hadiah. Perubahan tersimpan otomatis; pratinjau di kanan mengikuti.',
  },
  {
    title: 'Tamu: link personal dan WhatsApp',
    body: 'Tambahkan tamu satu per satu atau impor CSV. Setiap tamu mendapat link dengan namanya, dan Anda bisa mengantrekan pesan WhatsApp.',
  },
  {
    title: 'Pengaturan & riwayat versi',
    body: 'Di Pengaturan → Lainnya ada alamat undangan, privasi, dan riwayat versi. Simpan versi sebelum perubahan besar agar mudah dipulihkan.',
  },
  {
    title: 'Simpan & urungkan',
    body: 'Bilah bawah menampilkan status simpan. Tombol ↶ dan ↷ (atau Ctrl+Z / Ctrl+Shift+Z) membatalkan hingga 30 langkah perubahan desain.',
  },
];

function storageKey(invitationId: string): string {
  return `ud:tour:${invitationId}:v1`;
}

/**
 * Tur onboarding bertahap (Fase 13C). Muncul sekali per undangan, bisa
 * diulang dari halaman Bantuan, non-modal, dan menghormati reduced motion.
 */
export function DashboardTour({
  invitationId,
  autoStart = true,
}: {
  invitationId: string;
  autoStart?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!autoStart) return;
    try {
      if (window.localStorage.getItem(storageKey(invitationId)) !== 'done') setOpen(true);
    } catch {
      // localStorage diblokir (mode privat ketat): tur tetap bisa dipakai manual.
      setOpen(true);
    }
  }, [autoStart, invitationId]);

  useEffect(() => {
    const replay = (): void => {
      setStep(0);
      setOpen(true);
    };
    window.addEventListener(TOUR_REPLAY_EVENT, replay);
    return () => window.removeEventListener(TOUR_REPLAY_EVENT, replay);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // finish stabil pada render yang sama (tidak memakai state).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function finish(): void {
    setOpen(false);
    try {
      window.localStorage.setItem(storageKey(invitationId), 'done');
    } catch {
      // abaikan
    }
  }

  if (!open) return null;
  const current = STEPS[step] ?? STEPS[0]!;
  const last = step >= STEPS.length - 1;

  return (
    <section
      role="dialog"
      aria-labelledby="tour-title"
      aria-describedby="tour-body"
      data-testid="dashboard-tour"
      className="pointer-events-none fixed bottom-24 left-3 z-50 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-black/10 bg-white p-4 shadow-xl motion-reduce:transition-none sm:bottom-6 sm:left-6"
    >
      <div className="flex items-start gap-3">
        <Mascot className="h-14 w-14 shrink-0" decorative />
        <div className="min-w-0">
          <p className="text-muted text-[0.6rem] font-semibold tracking-[0.14em] uppercase">
            Tur · langkah {step + 1} dari {STEPS.length}
          </p>
          <h2 id="tour-title" className="text-sm font-semibold" data-testid="tour-title">
            {current.title}
          </h2>
        </div>
      </div>
      <p
        id="tour-body"
        data-testid="tour-body"
        className="text-muted mt-2 text-[0.74rem] leading-relaxed"
      >
        {current.body}
      </p>

      <div className="pointer-events-auto mt-3 flex flex-wrap gap-2">
        {last ? (
          <button
            type="button"
            onClick={finish}
            data-testid="tour-finish"
            className="min-h-11 rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 text-xs font-semibold text-white"
          >
            Selesai
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setStep((value) => value + 1)}
            data-testid="tour-next"
            className="min-h-11 rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 text-xs font-semibold text-white"
          >
            Lanjut
          </button>
        )}
        <button
          type="button"
          onClick={finish}
          data-testid="tour-enough"
          className="min-h-11 rounded-xl border border-black/10 bg-white px-4 text-xs font-medium"
        >
          Cukup
        </button>
        <button
          type="button"
          onClick={() => setStep(0)}
          className="text-muted min-h-11 rounded-xl px-2 text-[0.7rem] underline-offset-4 hover:underline"
        >
          Ulangi dari awal
        </button>
      </div>
    </section>
  );
}
