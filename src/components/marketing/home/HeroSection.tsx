'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { HERO } from '@/lib/marketing/copy';
import { cn } from '@/lib/utils';
import { Parallax } from '@/components/marketing/Parallax';

export interface HeroMockup {
  slug: string;
  name: string;
  image: string;
}

/**
 * Hero beranda (docs/14 §2.1): judul + aksen script, dua CTA, rotasi mockup
 * tema asli, dan tiga pilar bernomor. Rotasi hanya mengganti opacity (tanpa
 * layout shift) dan berhenti saat `prefers-reduced-motion`.
 */
export function HeroSection({ mockups }: { mockups: HeroMockup[] }) {
  const [index, setIndex] = useState(0);
  const frames = mockups.slice(0, 4);

  useEffect(() => {
    if (frames.length < 2) return;
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % frames.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [frames.length]);

  const active = frames[index] ?? frames[0];

  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden px-4 pt-6 pb-10 sm:px-6 sm:pt-10"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 size-[22rem] rounded-full bg-[radial-gradient(circle_at_center,rgba(225,29,72,0.16),transparent_65%)]"
      />
      <div className="mx-auto grid w-full max-w-6xl items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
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
            <Link
              href="/configuration/new"
              data-testid="hero-primary-cta"
              className="rounded-2xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-5 py-3 text-sm font-semibold text-white shadow-[0_16px_30px_-20px_rgba(225,29,72,0.9)]"
            >
              {HERO.primaryCta}
            </Link>
            <Link
              href="/design"
              data-testid="hero-secondary-cta"
              className="rounded-2xl border border-black/10 bg-white px-5 py-3 text-sm font-semibold"
            >
              {HERO.secondaryCta}
            </Link>
          </div>
          <p className="text-muted mt-2 text-[0.7rem]">{HERO.note}</p>
        </div>

        <div className="relative">
          <Parallax strength={14}>
            <div className="relative mx-auto aspect-[4/5] w-full max-w-[19rem]">
              {frames.map((mockup, frameIndex) => (
                <Image
                  key={mockup.slug}
                  src={mockup.image}
                  alt={`Mockup tema ${mockup.name}`}
                  fill
                  priority={frameIndex === 0}
                  fetchPriority={frameIndex === 0 ? 'high' : 'auto'}
                  // Ukuran kartu maksimal 19rem → cukup unduh varian 320px.
                  sizes="(max-width: 640px) 304px, 320px"
                  className={cn(
                    'rounded-[28px] border border-black/5 object-cover shadow-[0_30px_60px_-40px_rgba(0,0,0,0.6)] transition-opacity duration-700',
                    frameIndex === index ? 'opacity-100' : 'opacity-0',
                  )}
                />
              ))}
              {active ? (
                <Link
                  href={`/design/coba/${active.slug}`}
                  data-testid="hero-mockup-link"
                  className="absolute right-3 bottom-3 rounded-full bg-white/90 px-3 py-1.5 text-[0.68rem] font-semibold shadow"
                >
                  {active.name} · coba
                </Link>
              ) : null}
            </div>
          </Parallax>

          <ul className="mt-5 grid gap-2 sm:grid-cols-3">
            {HERO.pillars.map((pillar) => (
              <li key={pillar.number} className="rounded-2xl border border-black/5 bg-white/80 p-3">
                <p className="text-primary font-display text-sm">{pillar.number}</p>
                <p className="mt-0.5 text-sm font-semibold">{pillar.title}</p>
                <p className="text-muted mt-0.5 text-[0.7rem] leading-relaxed">{pillar.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
