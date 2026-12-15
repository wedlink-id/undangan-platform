'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Mascot } from '@/components/dashboard/assistant/Mascot';
import { TOUR_REPLAY_EVENT } from '@/components/dashboard/assistant/DashboardTour';

const MUTE_KEY = 'ud:assistant:muted';

interface Tip {
  title: string;
  body: string;
}

/**
 * Tips mengikuti area dashboard yang sedang terbuka. Menu dashboard dipilih
 * lewat `?menu=`/`?form=` (dan rute lama lewat pathname), jadi keduanya dibaca
 * agar tips tidak jatuh ke teks umum saat URL memakai query.
 */
function tipsFor(pathname: string, menuKey: string, formKey: string): Tip[] {
  const inGuests =
    menuKey === 'guests' || pathname.includes('/guests') || pathname.includes('/wishes');
  const inContent =
    pathname.includes('/content') ||
    pathname.includes('/gallery') ||
    (menuKey === 'appearance' && (formKey === 'content' || formKey === 'gallery'));
  const inAppearance = !inContent && (menuKey === 'appearance' || pathname.includes('/appearance'));
  const inSettings = menuKey === 'settings' || pathname.includes('/settings');

  if (inGuests) {
    return [
      {
        title: 'Impor tamu lebih cepat',
        body: 'Siapkan berkas CSV dengan kolom nama dan nomor WhatsApp, lalu impor. Baris ganda dilewati otomatis.',
      },
      {
        title: 'Kirim WhatsApp satu per satu',
        body: 'Pilih beberapa tamu → Antrean WA. Anda bisa menandai tidak terkirim bila nomor salah.',
      },
    ];
  }
  if (inContent) {
    return [
      {
        title: 'Isi dulu 6 kolom inti',
        body: 'Nama mempelai, tanggal, lokasi, dan cerita singkat sudah cukup untuk pratinjau yang layak dibagikan.',
      },
      {
        title: 'Simpan setengah jalan',
        body: 'Perubahan tersimpan otomatis. Status di bilah bawah menunjukkan kapan terakhir tersimpan.',
      },
    ];
  }
  if (inAppearance) {
    return [
      {
        title: 'Ganti tema aman',
        body: 'Konten tersimpan terpisah dari tema. Coba beberapa tema, isi undangan tidak akan hilang.',
      },
      {
        title: 'Urungkan dengan cepat',
        body: 'Tombol ↶ di bilah bawah membatalkan hingga 30 langkah perubahan desain.',
      },
    ];
  }
  if (inSettings) {
    return [
      {
        title: 'Simpan versi sebelum berubah besar',
        body: 'Di Lainnya → Riwayat versi, simpan cuplikan lalu pulihkan kapan saja tanpa kehilangan data tamu.',
      },
      {
        title: 'Privasi mesin pencari',
        body: 'Undangan pribadi sebaiknya tidak diindeks. Aktifkan hanya bila memang ingin ditemukan.',
      },
    ];
  }
  return [
    {
      title: 'Mulai dari tur singkat',
      body: 'Ikuti tur 6 langkah untuk mengenal Tampilan, Konten, Tamu, dan Pengaturan.',
    },
    {
      title: 'Butuh jawaban cepat?',
      body: 'Halaman Bantuan berisi pertanyaan umum, panduan, dan tombol lapor bug lewat WhatsApp.',
    },
  ];
}

/**
 * Asisten bantuan dengan maskot orisinal (Fase 13C). Non-modal, bisa
 * didiamkan, dan punya pintasan untuk mengulang tur.
 */
export function DashboardAssistant({
  invitationId,
  menuKey = '',
  formKey = '',
}: {
  invitationId: string;
  /** Menu & sub-menu aktif dari kerangka dashboard (bisa kosong di rute lama). */
  menuKey?: string;
  formKey?: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    try {
      setMuted(window.localStorage.getItem(MUTE_KEY) === '1');
    } catch {
      setMuted(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const tips = tipsFor(pathname, menuKey, formKey);

  const mute = (): void => {
    setMuted(true);
    setOpen(false);
    try {
      window.localStorage.setItem(MUTE_KEY, '1');
    } catch {
      // abaikan
    }
  };

  const unmute = (): void => {
    setMuted(false);
    setOpen(true);
    try {
      window.localStorage.removeItem(MUTE_KEY);
    } catch {
      // abaikan
    }
  };

  const replayTour = (): void => {
    window.dispatchEvent(new Event(TOUR_REPLAY_EVENT));
    setOpen(false);
  };

  return (
    // Tombol mengambang: di HP diletakkan di atas bilah tab bawah supaya tidak
    // tertutup navigasi, di layar lebar menempel di kanan bawah.
    <div className="fixed right-3 bottom-[4.5rem] z-40 md:right-6 md:bottom-6">
      {open ? (
        <section
          role="dialog"
          aria-labelledby="assistant-title"
          aria-modal="false"
          data-testid="assistant-panel"
          className="absolute right-0 bottom-16 z-50 max-h-[min(24rem,70vh)] w-[min(21rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-black/10 bg-white p-4 shadow-xl"
        >
          <div className="flex items-start gap-3">
            <Mascot className="h-12 w-12 shrink-0" decorative />
            <div>
              <h2 id="assistant-title" className="text-sm font-semibold">
                Kak Tera siap membantu
              </h2>
              <p className="text-muted text-[0.68rem]">
                Tips singkat sesuai halaman yang sedang dibuka.
              </p>
            </div>
          </div>

          <ul className="mt-3 space-y-2">
            {tips.map((tip) => (
              <li key={tip.title} className="rounded-xl bg-black/[0.03] px-3 py-2">
                <p className="text-[0.72rem] font-semibold">{tip.title}</p>
                <p className="text-muted text-[0.68rem] leading-relaxed">{tip.body}</p>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={replayTour}
              data-testid="assistant-replay-tour"
              className="min-h-11 rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 text-[0.7rem] font-semibold text-white"
            >
              Ulangi tur
            </button>
            <Link
              href={`/configuration/${invitationId}/help`}
              data-testid="assistant-help-link"
              className="inline-flex min-h-11 items-center rounded-xl border border-black/10 bg-white px-3 text-[0.7rem] font-medium"
            >
              Buka Bantuan
            </Link>
            <button
              type="button"
              onClick={mute}
              data-testid="assistant-mute"
              className="text-muted min-h-11 rounded-xl px-2 text-[0.68rem] underline-offset-4 hover:underline"
            >
              Diam dulu
            </button>
          </div>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => (muted ? unmute() : setOpen((value) => !value))}
        aria-expanded={open}
        aria-label={muted ? 'Tampilkan asisten bantuan' : 'Buka asisten bantuan'}
        data-testid="assistant-button"
        className="grid size-14 place-items-center rounded-full border border-black/5 bg-white shadow-[0_10px_30px_-12px_rgba(0,0,0,0.45)]"
      >
        <Mascot className={muted ? 'h-7 w-7 opacity-60' : 'h-10 w-10'} decorative />
      </button>
    </div>
  );
}
