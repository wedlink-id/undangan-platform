'use client';

// Mockup tema sudah berupa WebP berukuran pas: lewati optimizer Next agar
// tidak ada permintaan gambar yang menggantung (lihat next.config.ts).
import Image from 'next/image';
import Link from 'next/link';
import { TrackedLink } from '@/components/analytics/TrackedLink';
import { useEffect, useMemo, useRef, useState } from 'react';
import { HERO } from '@/lib/marketing/copy';
import { cn } from '@/lib/utils';
import { Parallax } from '@/components/marketing/Parallax';
import { usePrefersReducedMotion } from '@/themes/_core/motion/useReducedMotion';

export interface HeroMockup {
  slug: string;
  name: string;
  /** Satu layar penuh hasil pipa mockup (2x), tajam di layar retina. */
  image: string;
  variant: string;
  variantId: string;
}

/** Jeda rotasi otomatis mockup tema (docs/22 §1). */
const ROTATE_MS = 6000;

/**
 * Nama contoh yang tercetak di cover mockup. Dipakai sebagai placeholder
 * pratinjau sampai pengguna mengetik nama sendiri — bukan angka/klaim palsu,
 * hanya teks contoh seperti di template.
 */
const SAMPLE_BRIDE = 'Laras';
const SAMPLE_GROOM = 'Bima';

/**
 * Hero beranda (docs/14 §2.1 + docs/22 §1, Fase 26A):
 * judul + aksen script, dua CTA, satu ponsel besar yang tajam, pemilih tema,
 * rotasi otomatis 6 dtk (hormati reduced-motion), demo "Coba dengan nama
 * kalian" yang ikut mengubah overlay nama di cover, dan CTA yang membawa nama
 * ke form onboarding `/design/buat/[slug]?nama=`.
 */
export function HeroSection({ mockups }: { mockups: HeroMockup[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [bride, setBride] = useState('');
  const [groom, setGroom] = useState('');
  const reducedMotion = usePrefersReducedMotion();
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const active = mockups[activeIndex] ?? mockups[0];

  // Rotasi otomatis: berhenti saat hover/fokus, setelah pilih manual, dan saat
  // pengguna meminta animasi minimal.
  useEffect(() => {
    if (paused || reducedMotion || mockups.length <= 1) return;
    const id = setInterval(() => {
      setActiveIndex((index) => (index + 1) % mockups.length);
    }, ROTATE_MS);
    return () => clearInterval(id);
  }, [paused, reducedMotion, mockups.length]);

  useEffect(() => {
    return () => {
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
    };
  }, []);

  const previewBride = bride.trim() || SAMPLE_BRIDE;
  const previewGroom = groom.trim() || SAMPLE_GROOM;
  const hasCustomNames = bride.trim().length > 0 || groom.trim().length > 0;

  // Nama yang dibawa ke form onboarding: hanya bila pengguna mengetik.
  const onboardingHref = useMemo(() => {
    if (!active) return '/design';
    const base = `/design/buat/${active.slug}`;
    if (!hasCustomNames) return base;
    const name = [previewBride, previewGroom].filter(Boolean).join(' & ');
    return `${base}?nama=${encodeURIComponent(name)}`;
  }, [active, hasCustomNames, previewBride, previewGroom]);

  if (!active) return null;

  const demoHref = `/design/coba/${active.slug}${active.variantId ? `?varian=${active.variantId}` : ''}`;

  function selectTheme(index: number) {
    setActiveIndex(index);
    // Setelah pilih manual, jeda rotasi sebentar agar tidak "melompat" lagi.
    setPaused(true);
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => setPaused(false), ROTATE_MS * 2);
  }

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

        <div className="relative" data-testid="hero-preview">
          <Parallax strength={12}>
            <div
              className="relative mx-auto w-[15.5rem] sm:w-[17.5rem]"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onFocusCapture={() => setPaused(true)}
              onBlurCapture={() => setPaused(false)}
            >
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
                    className={cn(
                      'h-auto w-full object-cover',
                      !reducedMotion && 'transition-opacity duration-500',
                    )}
                  />
                  {/* Overlay nama di cover — pratinjau nyata dari input pengguna. */}
                  <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 flex-col items-center px-6 text-center">
                    <span className="text-[0.55rem] font-semibold tracking-[0.22em] text-white/80 uppercase [text-shadow:0_1px_3px_rgba(0,0,0,0.55)]">
                      The Wedding Of
                    </span>
                    <span
                      className="font-script mt-1 text-2xl leading-tight text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.6)]"
                      data-testid="hero-name-preview"
                    >
                      {previewBride} &amp; {previewGroom}
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-black/10"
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
                onClick={() => selectTheme(index)}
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
              href={demoHref}
              data-testid="hero-mockup-link"
              className="text-primary text-[0.72rem] font-semibold underline underline-offset-4"
            >
              Lihat {active.name} · {active.variant}
            </Link>
          </p>

          {/* Demo "Coba dengan nama kalian" (docs/22 §1). */}
          <div className="mx-auto mt-4 max-w-sm rounded-2xl border border-black/10 bg-white p-3">
            <p className="text-[0.7rem] font-semibold">Coba dengan nama kalian</p>
            <div className="mt-2 flex items-center gap-2">
              <label className="sr-only" htmlFor="hero-name-bride">
                Nama mempelai pertama
              </label>
              <input
                id="hero-name-bride"
                data-testid="hero-name-bride"
                value={bride}
                onChange={(event) => setBride(event.target.value.slice(0, 24))}
                placeholder={SAMPLE_BRIDE}
                autoComplete="off"
                className="min-h-10 w-full rounded-xl border border-black/15 bg-white px-2.5 text-sm"
              />
              <span aria-hidden="true" className="text-muted text-sm">
                &amp;
              </span>
              <label className="sr-only" htmlFor="hero-name-groom">
                Nama mempelai kedua
              </label>
              <input
                id="hero-name-groom"
                data-testid="hero-name-groom"
                value={groom}
                onChange={(event) => setGroom(event.target.value.slice(0, 24))}
                placeholder={SAMPLE_GROOM}
                autoComplete="off"
                className="min-h-10 w-full rounded-xl border border-black/15 bg-white px-2.5 text-sm"
              />
            </div>
            <TrackedLink
              event="create_invitation_click"
              eventProps={{ from: 'hero-demo' }}
              href={onboardingHref}
              data-testid="hero-continue-cta"
              className="mt-2 inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-[#e11d48] px-3 text-xs font-semibold text-white"
            >
              Lanjutkan dengan desain ini
            </TrackedLink>
          </div>
        </div>
      </div>
    </section>
  );
}
