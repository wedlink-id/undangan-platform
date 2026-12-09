'use client';

// Mockup tema sudah berupa WebP berukuran pas: lewati optimizer Next agar
// tidak ada permintaan gambar yang menggantung (lihat next.config.ts).
import Image from 'next/image';
import Link from 'next/link';
import { TrackedLink } from '@/components/analytics/TrackedLink';
import { useState } from 'react';
import { HERO } from '@/lib/marketing/copy';
import { cn } from '@/lib/utils';
import { Parallax } from '@/components/marketing/Parallax';

export interface HeroMockup {
  slug: string;
  name: string;
  /** Satu layar penuh hasil pipa mockup (2x), tajam di layar retina. */
  image: string;
  variant: string;
  variantId: string;
}

/**
 * Hero beranda (docs/14 §2.1): judul + aksen script, dua CTA, satu ponsel
 * besar yang tajam (gambar 420×747 @2x, bukan kartu 3 HP yang mengecil),
 * pemilih tema kecil, dan tiga pilar bernomor.
 */
export function HeroSection({ mockups }: { mockups: HeroMockup[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = mockups[activeIndex] ?? mockups[0];
  if (!active) return null;

  const href = `/design/coba/${active.slug}${active.variantId ? `?varian=${active.variantId}` : ''}`;

  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden px-4 pt-6 pb-10 sm:px-6 sm:pt-10"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 size-[22rem] rounded-full bg-[radial-gradient(circle_at_center,rgba(225,29,72,0.16),transparent_65%)]"
      />
      <div className="mx-auto grid w-full max-w-6xl items-center gap-8 lg:grid-cols-[1.02fr_0.98fr]">
        <div>
          <p className="text-primary text-[0.62rem] font-semibold tracking-[0.24em] uppercase">
            {HERO.eyebrow}
          </p>
          <h1
            id="hero-title"
            className="font-display mt-2 text-[2.1rem] leading-[1.08] text-balance sm:text-5xl"
          >
            {HERO.title}{' '}
            <span className="font-script text-primary block text-[2.5rem] leading-[1.15] sm:text-6xl">
              {HERO.titleAccent}
            </span>
          </h1>
          <p className="text-muted mt-3 max-w-lg text-sm leading-relaxed sm:text-base">
            {HERO.lead}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <TrackedLink
              event="create_invitation_click"
              eventProps={{ from: 'hero' }}
              href="/configuration/new"
              data-testid="hero-primary-cta"
              className="rounded-2xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-5 py-3 text-sm font-semibold text-white shadow-[0_16px_30px_-20px_rgba(225,29,72,0.9)]"
            >
              {HERO.primaryCta}
            </TrackedLink>
            <Link
              href="/design"
              data-testid="hero-secondary-cta"
              className="rounded-2xl border border-black/10 bg-white px-5 py-3 text-sm font-semibold"
            >
              {HERO.secondaryCta}
            </Link>
          </div>
          <p className="text-muted mt-2 text-[0.7rem]">{HERO.note}</p>

          <ul className="mt-6 grid gap-2 sm:grid-cols-3">
            {HERO.pillars.map((pillar) => (
              <li key={pillar.number} className="rounded-2xl border border-black/5 bg-white/80 p-3">
                <p className="text-primary font-display text-sm">{pillar.number}</p>
                <p className="mt-0.5 text-sm font-semibold">{pillar.title}</p>
                <p className="text-muted mt-0.5 text-[0.7rem] leading-relaxed">{pillar.text}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative">
          <Parallax strength={12}>
            <div className="relative mx-auto w-[15.5rem] sm:w-[17.5rem]">
              {/* Bingkai ponsel: sudut membulat, bezel tipis, bayangan lembut. */}
              <div className="relative rounded-[2.2rem] border border-black/10 bg-black/85 p-1.5 shadow-[0_36px_70px_-40px_rgba(0,0,0,0.65)]">
                <div className="relative overflow-hidden rounded-[1.85rem] bg-[#f5f2f1]">
                  <Image
                    key={active.slug}
                    src={active.image}
                    alt={`Pratinjau tema ${active.name}`}
                    width={420}
                    height={747}
                    unoptimized
                    priority
                    fetchPriority="high"
                    sizes="(max-width: 640px) 248px, 280px"
                    className="h-auto w-full object-cover"
                  />
                </div>
              </div>
              <span
                aria-hidden="true"
                className="absolute inset-x-10 -bottom-3 -z-10 h-6 rounded-full bg-black/20 blur-xl"
              />
            </div>
          </Parallax>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
            {mockups.slice(0, 4).map((mockup, index) => (
              <button
                key={mockup.slug}
                type="button"
                data-testid={`hero-theme-switch-${mockup.slug}`}
                aria-pressed={index === activeIndex}
                onClick={() => setActiveIndex(index)}
                className={cn(
                  'inline-flex min-h-11 items-center rounded-full border px-2.5 text-[0.66rem] font-medium transition-colors',
                  index === activeIndex
                    ? 'border-black bg-black text-white'
                    : 'border-black/10 bg-white text-black/60 hover:border-black/30',
                )}
              >
                {mockup.name}
              </button>
            ))}
          </div>
          <p className="mt-2 text-center">
            <Link
              href={href}
              data-testid="hero-mockup-link"
              className="text-primary text-[0.72rem] font-semibold underline underline-offset-4"
            >
              Lihat {active.name} · {active.variant}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
