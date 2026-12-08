import { DASHBOARD } from '@/lib/marketing/copy';
import { Reveal } from '@/components/marketing/Reveal';
import { SectionHeading, SurfaceCard } from '@/components/marketing/ui';

/** Potongan layar dasbor dalam bentuk rangka HTML/CSS (bukan screenshot palsu). */
const SCREENS = [
  { id: 'ringkasan', title: 'Ringkasan', lines: [70, 45, 88] },
  { id: 'tamu', title: 'Kabar tamu', lines: [60, 82, 40] },
  { id: 'rsvp', title: 'RSVP', lines: [48, 66, 30] },
  { id: 'hadiah', title: 'Hadiah', lines: [76, 52, 64] },
] as const;

/**
 * Section dasbor (docs/14 §2.8): sembilan poin fitur bernomor, potongan layar,
 * dan enam keunggulan kecil. Semua teks berasal dari `DASHBOARD` (naskah kita).
 */
export function DashboardSection() {
  return (
    <section aria-labelledby="dashboard-title" className="px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <Reveal>
          <SectionHeading
            id="dashboard-title"
            eyebrow={DASHBOARD.eyebrow}
            title={DASHBOARD.title}
            lead={DASHBOARD.lead}
          />
        </Reveal>

        <div className="mt-4 grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
          <Reveal>
            <ol className="grid gap-2 sm:grid-cols-2" data-testid="dashboard-points">
              {DASHBOARD.points.map((point, index) => (
                <li key={point.title} className="rounded-2xl bg-white/80 p-2.5 ring-1 ring-black/5">
                  <p className="text-primary/70 font-display text-[0.7rem]">
                    {String(index + 1).padStart(2, '0')}
                  </p>
                  <p className="text-[0.8rem] font-semibold">{point.title}</p>
                  <p className="text-muted mt-0.5 text-[0.65rem] leading-relaxed">{point.text}</p>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal delay={80}>
            <div className="rounded-[26px] border border-black/5 bg-white p-3 shadow-[0_26px_60px_-44px_rgba(0,0,0,0.6)]">
              <div className="flex items-center gap-1.5 border-b border-black/5 pb-2">
                <span className="size-2 rounded-full bg-[#e11d48]/60" aria-hidden="true" />
                <span className="size-2 rounded-full bg-[#c9a24b]/60" aria-hidden="true" />
                <span className="size-2 rounded-full bg-black/15" aria-hidden="true" />
                <p className="text-muted ml-1 text-[0.58rem]">Dasbor undangan</p>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {SCREENS.map((screen) => (
                  <div key={screen.id} className="rounded-xl bg-[#fbf5f6] p-2">
                    <p className="text-[0.58rem] font-semibold">{screen.title}</p>
                    <div className="mt-1.5 space-y-1">
                      {screen.lines.map((width, index) => (
                        <span
                          key={`${screen.id}-${index}`}
                          className="block h-1.5 rounded-full bg-black/10"
                          style={{ width: `${width}%` }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>

        <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {DASHBOARD.perks.map((perk, index) => (
            <Reveal as="li" key={perk.title} delay={index * 40}>
              <SurfaceCard tone="cream" className="h-full">
                <p className="text-[0.78rem] font-semibold">{perk.title}</p>
                <p className="text-muted mt-0.5 text-[0.68rem] leading-relaxed">{perk.text}</p>
              </SurfaceCard>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
