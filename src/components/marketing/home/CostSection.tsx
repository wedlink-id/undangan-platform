import { COST } from '@/lib/marketing/copy';
import { PAYMENT_SETTINGS } from '@/lib/payments/pricing';
import { costAddons } from '@/lib/marketing/cost-estimate';
import { Reveal } from '@/components/marketing/Reveal';
import { SectionHeading } from '@/components/marketing/ui';
import { CostCalculator } from '@/components/marketing/home/CostCalculator';
import type { PlanRecord } from '@/types/dto';

/**
 * Section kalkulator biaya (docs/22 §2, Fase 26C). Harga paket, add-on, dan
 * biaya admin dibaca dari konfigurasi — section tidak menulis angka sendiri.
 */
export function CostSection({ plans }: { plans: PlanRecord[] }) {
  if (!plans.some((plan) => plan.isActive && plan.price > 0)) return null;

  return (
    <section id="kalkulator" aria-labelledby="cost-title" className="px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <Reveal>
          <SectionHeading
            id="cost-title"
            eyebrow={COST.eyebrow}
            title={COST.title}
            accent={COST.titleAccent}
            lead={COST.lead}
          />
        </Reveal>

        <Reveal delay={60} className="mt-4">
          <CostCalculator
            plans={plans}
            addons={costAddons()}
            adminFee={PAYMENT_SETTINGS.adminFee}
          />
        </Reveal>
      </div>
    </section>
  );
}
