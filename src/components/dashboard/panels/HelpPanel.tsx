'use client';

import { useState } from 'react';
import { TOUR_REPLAY_EVENT } from '@/components/dashboard/assistant/DashboardTour';
import { waLinkFor } from '@/lib/contact';
import { FAQ } from '@/lib/marketing/copy';

const GUIDE_LINKS = [
  { title: 'Mengisi data mempelai & acara', hint: '6 kolom inti, bisa disimpan setengah jalan.' },
  { title: 'Mengundang tamu dengan nama', hint: 'Impor CSV/XLSX, atau tambah satu per satu.' },
  {
    title: 'Mengganti tema tanpa kehilangan isi',
    hint: 'Konten tersimpan di database, bukan di tema.',
  },
  { title: 'Menambah foto & musik', hint: 'Batas ukuran dan format yang didukung.' },
];

/**
 * Panel Bantuan (docs/15 §7): pencarian FAQ, panduan, ulang tur, chat WhatsApp,
 * dan lapor bug. Semua tautan nyata; tombol "Ulangi tur" memicu tur dasbor.
 */
export function HelpPanel({ formKey }: { formKey: string }) {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<string>(formKey);

  const normalized = query.trim().toLowerCase();
  const faq = FAQ.filter(
    (item) =>
      normalized.length === 0 ||
      item.question.toLowerCase().includes(normalized) ||
      item.answer.toLowerCase().includes(normalized),
  );

  return (
    <div className="space-y-3" data-testid="help-panel">
      <header>
        <h1 className="font-display text-2xl">Bantuan</h1>
        <p className="text-muted text-sm">Cari jawaban, ikuti panduan, atau hubungi kami.</p>
      </header>

      <div className="flex flex-wrap gap-1.5">
        {[
          { key: 'faq', label: 'Pertanyaan umum' },
          { key: 'panduan', label: 'Panduan' },
          { key: 'lapor', label: 'Lapor bug' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTopic(item.key)}
            data-testid={`help-tab-${item.key}`}
            aria-pressed={topic === item.key}
            className={
              'inline-flex min-h-11 items-center rounded-full px-3 text-[0.7rem] font-medium ' +
              (topic === item.key ? 'bg-[#e11d48] text-white' : 'text-ink/70 bg-white')
            }
          >
            {item.label}
          </button>
        ))}
      </div>

      {topic === 'faq' ? (
        <section className="rounded-card border border-black/5 bg-white p-4 shadow-sm">
          <label className="text-xs font-semibold" htmlFor="help-search">
            Cari pertanyaan
          </label>
          <input
            id="help-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="mis. musik, tamu, bayar"
            data-testid="help-search"
            className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
          />
          <ul className="mt-3 space-y-1.5" data-testid="help-faq-list">
            {faq.length === 0 ? (
              <li className="text-muted text-xs">
                Tidak ada pertanyaan yang cocok. Coba kata lain atau hubungi kami.
              </li>
            ) : (
              faq.map((item) => (
                <li key={item.question}>
                  <details className="rounded-xl border border-black/5 px-3 py-2">
                    <summary className="cursor-pointer text-xs font-semibold">
                      {item.question}
                    </summary>
                    <p className="text-muted mt-1 text-[0.72rem] leading-relaxed">{item.answer}</p>
                  </details>
                </li>
              ))
            )}
          </ul>
        </section>
      ) : null}

      {topic === 'panduan' ? (
        <section className="rounded-card border border-black/5 bg-white p-4 shadow-sm">
          <ul className="space-y-2 text-xs" data-testid="help-guides">
            {GUIDE_LINKS.map((guide) => (
              <li key={guide.title} className="rounded-xl bg-black/[0.03] px-3 py-2">
                <p className="font-semibold">{guide.title}</p>
                <p className="text-muted">{guide.hint}</p>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(TOUR_REPLAY_EVENT))}
              data-testid="help-replay-tour"
              className="inline-flex min-h-11 items-center rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 text-xs font-semibold text-white"
            >
              Ulangi tur dasbor
            </button>
            <p className="text-muted text-[0.68rem]">
              Tur 6 langkah: Tampilan, Konten, Tamu, Pengaturan, dan cara membatalkan perubahan.
            </p>
          </div>
        </section>
      ) : null}

      {topic === 'lapor' ? (
        <section className="rounded-card border border-black/5 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold">Laporkan masalah</p>
          <p className="text-muted mt-1 text-[0.72rem] leading-relaxed">
            Sertakan langkah yang Anda lakukan, apa yang diharapkan, dan apa yang terjadi. Tangkapan
            layar sangat membantu. Kami balas lewat WhatsApp pada jam kerja.
          </p>
          <a
            href={waLinkFor('Halo, saya ingin melaporkan masalah di dashboard undangan.')}
            target="_blank"
            rel="noreferrer"
            data-testid="help-report-wa"
            className="mt-3 inline-flex rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-xs font-semibold text-white"
          >
            Lapor lewat WhatsApp
          </a>
        </section>
      ) : null}

      <a
        href={waLinkFor('Halo, saya butuh bantuan mengelola undangan.')}
        target="_blank"
        rel="noreferrer"
        data-testid="help-chat-wa"
        className="flex min-h-11 items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800"
      >
        <span>Chat tim dukungan lewat WhatsApp</span>
        <span aria-hidden="true">→</span>
      </a>
    </div>
  );
}
