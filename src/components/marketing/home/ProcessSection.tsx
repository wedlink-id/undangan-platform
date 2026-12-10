import { GUARANTEE, PROCESS } from '@/lib/marketing/copy';
import { Reveal } from '@/components/marketing/Reveal';
import { SectionHeading } from '@/components/marketing/ui';

/**
 * Proses 4 langkah + blok jaminan (docs/22 §2, Fase 26C).
 *
 * Garis penghubung memakai gradien CSS (bukan animasi JS) supaya tetap ringan
 * dan otomatis nonaktif ketika pengguna memilih `prefers-reduced-motion`.
 */
export function ProcessSection() {
  return (
    <section aria-labelledby="process-title" className="px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <Reveal>
          <SectionHeading
            id="process-title"
            eyebrow={PROCESS.eyebrow}
            title={PROCESS.title}
            accent={PROCESS.titleAccent}
            lead={PROCESS.lead}
          />
        </Reveal>

        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" data-testid="process-steps">
          {PROCESS.steps.map((step, index) => (
            <Reveal as="li" key={step.id} delay={index * 70}>
              <div className="relative h-full rounded-[22px] border border-black/5 bg-white p-4">
                <span
                  aria-hidden
                  className="font-display text-primary/25 absolute top-2 right-3 text-2xl leading-none"
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <p className="font-display text-base">{step.title}</p>
                <p className="text-muted mt-1 text-[0.72rem] leading-relaxed">{step.text}</p>
                {index < PROCESS.steps.length - 1 ? (
                  <span
                    aria-hidden
                    className="via-primary/30 absolute top-1/2 -right-2 hidden h-px w-4 bg-gradient-to-r from-transparent to-transparent lg:block"
                  />
                ) : null}
              </div>
            </Reveal>
          ))}
        </ol>

        <Reveal delay={80} className="mt-4">
          <div
            className="rounded-[24px] border border-black/5 bg-[#fffcfc] p-4"
            data-testid="guarantee-block"
          >
            <p className="font-display text-lg">{GUARANTEE.title}</p>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {GUARANTEE.items.map((item) => (
                <li key={item.id} data-testid={`guarantee-${item.id}`}>
                  <p className="text-[0.78rem] font-semibold">{item.title}</p>
                  <p className="text-muted mt-0.5 text-[0.68rem] leading-snug">{item.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
