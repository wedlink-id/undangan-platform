import Link from 'next/link';
import { GUESTBOOK } from '@/lib/marketing/copy';
import { Reveal } from '@/components/marketing/Reveal';
import { SectionHeading, SoonBadge } from '@/components/marketing/ui';

/**
 * Section Buku Tamu Digital (docs/14 §2.9): lima langkah hari H + tangkapan
 * aplikasi usher (rangka HTML) + layar sapa. Fiturnya belum dibangun, jadi
 * ditandai "segera hadir" dan tidak dijanjikan bisa dipakai hari ini.
 */
export function GuestbookSection() {
  return (
    <section id="buku-tamu" aria-labelledby="guestbook-title" className="px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-6xl rounded-[28px] border border-black/5 bg-white/70 p-4 sm:p-6">
        <Reveal>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <SectionHeading
              id="guestbook-title"
              eyebrow={GUESTBOOK.eyebrow}
              title={GUESTBOOK.title}
              lead={GUESTBOOK.lead}
            />
            <SoonBadge label={GUESTBOOK.status} />
          </div>
        </Reveal>

        <ol className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5" data-testid="guestbook-steps">
          {GUESTBOOK.steps.map((step, index) => (
            <Reveal as="li" key={step.number} delay={index * 50}>
              <div className="h-full rounded-2xl bg-white p-3 ring-1 ring-black/5">
                <span className="text-primary font-display text-lg leading-none">
                  {step.number}
                </span>
                <p className="mt-1 text-[0.78rem] font-semibold">{step.title}</p>
                <p className="text-muted mt-0.5 text-[0.65rem] leading-relaxed">{step.text}</p>
              </div>
            </Reveal>
          ))}
        </ol>

        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_0.8fr]">
          <div className="rounded-[22px] border border-black/5 bg-[#fbf5f6] p-3">
            <p className="text-[0.6rem] font-semibold tracking-[0.16em] uppercase">
              Aplikasi usher
            </p>
            <div className="mt-2 flex items-center gap-2 rounded-2xl bg-white p-2.5">
              <span
                aria-hidden="true"
                className="grid size-10 place-items-center rounded-xl bg-black/[0.06] text-[0.6rem]"
              >
                QR
              </span>
              <div className="min-w-0">
                <p className="truncate text-[0.72rem] font-semibold">Budi Santoso</p>
                <p className="text-muted text-[0.6rem]">Meja 4 · Keluarga mempelai wanita</p>
              </div>
              <span className="ml-auto rounded-full bg-emerald-600 px-2 py-1 text-[0.55rem] font-semibold text-white">
                Hadir
              </span>
            </div>
          </div>

          <div className="rounded-[22px] bg-[#241a1e] p-3 text-center text-white">
            <p className="text-[0.55rem] tracking-[0.2em] uppercase opacity-70">Layar sapa</p>
            <p className="font-script mt-1 text-2xl">Selamat datang, Budi</p>
            <p className="mt-1 text-[0.6rem] opacity-75">Terima kasih sudah hadir di hari kami.</p>
          </div>
        </div>

        <p className="text-muted mt-3 text-[0.68rem]">
          {GUESTBOOK.statusNote}{' '}
          <Link
            href="/pricelist#buku-tamu"
            className="text-primary font-semibold underline underline-offset-4"
          >
            Lihat rencana paketnya
          </Link>
        </p>
      </div>
    </section>
  );
}
