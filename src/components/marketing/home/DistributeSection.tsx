import { DISTRIBUTE } from '@/lib/marketing/copy';
import { Reveal } from '@/components/marketing/Reveal';
import { SectionHeading, SurfaceCard } from '@/components/marketing/ui';

/**
 * Section "Sebar ke tamu" (docs/14 §2.7): lima fitur dengan badge paket,
 * mockup layar daftar tamu, dan kartu percakapan WhatsApp.
 * Mockup layar dibuat dari elemen HTML/CSS — bukan tangkapan layar palsu.
 */
export function DistributeSection() {
  return (
    <section aria-labelledby="distribute-title" className="px-4 py-8 sm:px-6">
      <div className="mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[1fr_0.85fr]">
        <div>
          <Reveal>
            <SectionHeading
              id="distribute-title"
              eyebrow={DISTRIBUTE.eyebrow}
              title={DISTRIBUTE.title}
              lead={DISTRIBUTE.lead}
            />
          </Reveal>

          <ul className="mt-4 grid gap-2 sm:grid-cols-2" data-testid="distribute-features">
            {DISTRIBUTE.features.map((feature, index) => (
              <Reveal as="li" key={feature.title} delay={index * 60}>
                <SurfaceCard className="h-full">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold">{feature.title}</p>
                    <span className="text-muted shrink-0 rounded-full bg-black/[0.05] px-2 py-0.5 text-[0.5rem] font-semibold tracking-wide uppercase">
                      {feature.badge}
                    </span>
                  </div>
                  <p className="text-muted mt-1 text-[0.7rem] leading-relaxed">{feature.text}</p>
                </SurfaceCard>
              </Reveal>
            ))}
          </ul>
        </div>

        <Reveal className="lg:pt-10">
          <div className="flex flex-col gap-3">
            <div className="rounded-[26px] border border-black/5 bg-white p-3 shadow-[0_24px_50px_-40px_rgba(0,0,0,0.6)]">
              <div className="flex items-center justify-between border-b border-black/5 pb-2">
                <p className="text-[0.7rem] font-semibold">Daftar tamu</p>
                <span className="text-muted text-[0.6rem]">128 tamu</span>
              </div>
              <ul className="mt-2 space-y-1.5" data-testid="guest-list-mockup">
                {[
                  { name: 'Budi Santoso', group: 'Keluarga', state: 'Sudah buka' },
                  { name: 'Rani & Dito', group: 'Rekan kerja', state: 'Belum buka' },
                  { name: 'Ibu Sri Wahyuni', group: 'Tetangga', state: 'Sudah buka' },
                ].map((guest) => (
                  <li
                    key={guest.name}
                    className="flex items-center justify-between rounded-xl bg-black/[0.03] px-2.5 py-1.5"
                  >
                    <span>
                      <span className="block text-[0.7rem] font-medium">{guest.name}</span>
                      <span className="text-muted block text-[0.58rem]">{guest.group}</span>
                    </span>
                    <span className="text-muted text-[0.55rem]">{guest.state}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[26px] border border-emerald-500/20 bg-[#f2fbf5] p-3">
              <p className="text-[0.6rem] font-semibold tracking-[0.16em] text-emerald-700 uppercase">
                {DISTRIBUTE.chatTitle}
              </p>
              <ul className="mt-2 space-y-1.5">
                {DISTRIBUTE.chatLines.map((line) => (
                  <li
                    key={line.text}
                    className={
                      line.from === 'us'
                        ? 'ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-emerald-700 px-2.5 py-1.5 text-[0.62rem] text-white'
                        : 'mr-auto max-w-[85%] rounded-2xl rounded-bl-sm bg-white px-2.5 py-1.5 text-[0.62rem]'
                    }
                  >
                    {line.text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
