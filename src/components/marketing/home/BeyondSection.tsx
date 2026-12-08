import Link from 'next/link';
import { BEYOND } from '@/lib/marketing/copy';
import { Reveal } from '@/components/marketing/Reveal';
import { SectionHeading, SoonBadge } from '@/components/marketing/ui';

/**
 * Section "Lebih dari undangan" (docs/14 §2.12): Reveal Date, program vendor,
 * dan acara lain. Ketiganya belum dibangun → ditandai "segera hadir" dan
 * tautannya menuju bagian rencana di halaman harga, bukan tautan mati.
 */
export function BeyondSection() {
  return (
    <section aria-labelledby="beyond-title" className="px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <Reveal>
          <SectionHeading id="beyond-title" title={BEYOND.title} lead={BEYOND.lead} />
        </Reveal>

        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {BEYOND.cards.map((card, index) => (
            <Reveal as="li" key={card.id} delay={index * 60}>
              <Link
                href={card.href}
                data-testid={`beyond-${card.id}`}
                className="marketing-ornament flex h-full flex-col rounded-[24px] border border-black/5 bg-white p-4 transition-shadow hover:shadow-[0_22px_44px_-34px_rgba(0,0,0,0.55)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-lg">{card.title}</p>
                  <SoonBadge label={card.status} />
                </div>
                <p className="text-muted mt-1 text-[0.72rem] leading-relaxed">{card.text}</p>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
