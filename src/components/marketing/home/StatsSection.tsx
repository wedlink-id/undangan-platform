import type { StatItem } from '@/lib/marketing/stats';
import { Reveal } from '@/components/marketing/Reveal';

/**
 * Angka bukti sosial (docs/14 §2.2). Semua nilai berasal dari data nyata
 * (`statItems`), jadi tidak ada angka karangan; bila daftar kosong section
 * tidak dirender sama sekali.
 */
export function StatsSection({ items, caption }: { items: StatItem[]; caption?: string }) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="stats-title" className="px-4 py-6 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <h2 id="stats-title" className="sr-only">
          Angka platform
        </h2>
        <ul
          className="grid grid-cols-2 gap-2 rounded-[24px] border border-black/5 bg-white/80 p-3 sm:grid-cols-4"
          data-testid="stats-grid"
        >
          {items.map((item, index) => (
            <Reveal as="li" key={item.id} delay={index * 50} className="text-center">
              <p
                className="font-display text-2xl leading-none sm:text-3xl"
                data-testid={`stat-${item.id}`}
              >
                {item.value}
              </p>
              <p className="text-muted mt-1 text-[0.62rem] leading-snug">{item.label}</p>
            </Reveal>
          ))}
        </ul>
        <p className="text-muted mt-2 text-center text-[0.6rem]" data-testid="stats-caption">
          {caption ?? 'Dihitung langsung dari katalog dan paket yang aktif di platform ini.'}
        </p>
      </div>
    </section>
  );
}
