import Link from 'next/link';
import { PRICING_SECTION } from '@/lib/marketing/copy';
import { Reveal } from '@/components/marketing/Reveal';
import { SectionHeading } from '@/components/marketing/ui';
import { PlanCards } from '@/components/marketing/PlanCards';
import type { PlanRecord } from '@/types/dto';

/** Kartu harga beranda (docs/14 §2.10) — harga dari tabel `plans`. */
export function PricingSection({ plans }: { plans: PlanRecord[] }) {
  if (plans.length === 0) return null;

  return (
    <section id="harga" aria-labelledby="pricing-title" className="px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <Reveal>
          <SectionHeading
            id="pricing-title"
            eyebrow={PRICING_SECTION.eyebrow}
            title={PRICING_SECTION.title}
            lead={PRICING_SECTION.lead}
            align="center"
          />
        </Reveal>

        <Reveal delay={60} className="mt-4">
          <PlanCards plans={plans} />
        </Reveal>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-[0.68rem]">
          <p className="text-muted">{PRICING_SECTION.footnote}</p>
          <Link
            href="/pricelist"
            data-testid="pricing-detail-link"
            className="text-primary font-semibold underline underline-offset-4"
          >
            {PRICING_SECTION.detailCta} →
          </Link>
        </div>
      </div>
    </section>
  );
}
