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
import { HeroCoverArt } from '@/components/marketing/home/HeroCoverArt';

/** Token warna tema untuk bingkai & pratinjau hero (docs/14 §6). */
export interface HeroPalette {
  primary: string;
  accent: string;
  bg: string;
  onBg: string;
}

export interface HeroMockup {
  slug: string;
  name: string;
  /** Satu layar penuh hasil pipa mockup (2x), tajam di layar retina. */
  image: string;
  variant: string;
  variantId: string;
  /** Palet tema asli — dipakai pratinjau hero tanpa mengubah aset tema. */
  palette: HeroPalette;
}

/** Jeda rotasi otomatis mockup tema (docs/22 §1). */
const ROTATE_MS = 6000;

/**
 * Nama contoh yang tercetak di cover pratinjau. Dipakai sebagai placeholder
 * sampai pengguna mengetik nama sendiri — bukan angka/klaim palsu, hanya teks
 * contoh seperti di template.
 */
const SAMPLE_BRIDE = 'Laras';
const SAMPLE_GROOM = 'Bima';

/**
 * Ornamen sudut lengkung: tangkai kecil simetris yang diletakkan di dalam
 * lengkung (bukan di tepi bingkai) sehingga tidak pernah terpotong.
 */
function HeroSprig({ color }: { color: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 80 24"
      className="pointer-events-none absolute top-2.5 left-1/2 h-4 w-16 -translate-x-1/2"
      fill="none"
      stroke={color}
      strokeWidth="1"
      strokeLinecap="round"
    >
      <path d="M40 20V8" />
      <path d="M40 14c-6-1-10-4-12-8 6 0 10 3 12 8Z" fill={color} fillOpacity="0.28" />
      <path d="M40 14c6-1 10-4 12-8-6 0-10 3-12 8Z" fill={color} fillOpacity="0.28" />
      <path d="M40 10c-3-2-5-5-5-8 4 1 5 4 5 8Z" fill={color} fillOpacity="0.22" />
      <path d="M40 10c3-2 5-5 5-8-4 1-5 4-5 8Z" fill={color} fillOpacity="0.22" />
    </svg>
  );
}

/**
 * Hero beranda (docs/14 §2.1 + docs/22 §1, Fase 26A):
 * judul serif display + satu kata kunci script berwarna aksen, dua CTA, dan
 * satu ponsel berisi pratinjau cover tema yang berganti otomatis tiap 6 dtk
 * (hormati reduced-motion). Lengkung cover diisi foto demo `public/demo/hero.*`
 * bila ada, atau ilustrasi siluet SVG buatan sendiri berwarna tema. Nama
 * pasangan hanya tampil satu kali di kartu cover dan ikut berubah dari demo
 * "Coba dengan nama kalian"; CTA membawa nama ke `/design/buat/[slug]?nama=`.
 */
export function HeroSection({
  mockups,
  heroPhoto = null,
}: {
  mockups: HeroMockup[];
  /** Path publik foto pasangan demo (mis. `/demo/hero.webp`) bila tersedia. */
  heroPhoto?: string | null;
}) {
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
  // Nama panjang tetap muat di kartu cover tanpa terpotong (maks 2 baris).
  const nameLength = `${previewBride} & ${previewGroom}`.length;
  const nameSizeClass =
    nameLength > 30 ? 'text-[1.05rem]' : nameLength > 20 ? 'text-[1.25rem]' : 'text-[1.45rem]';

  // Nama yang dibawa ke form onboarding: hanya bila pengguna mengetik.
  const onboardingHref = useMemo(() => {
    if (!active) return '/design';
    const base = `/design/buat/${active.slug}`;
    if (!hasCustomNames) return base;
    const name = [previewBride, previewGroom].filter(Boolean).join(' & ');
    return `${base}?nama=${encodeURIComponent(name)}`;
  }, [active, hasCustomNames, previewBride, previewGroom]);

  if (!active) return null;

  const palette = active.palette;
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
      {/* Latar hero: krem hangat dengan washes lembut agar pratinjau tidak pucat. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_85%_at_50%_-12%,#fff1f3_0%,#fffcfc_46%,#fff7f2_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-20 size-[22rem] rounded-full bg-[radial-gradient(circle_at_center,rgba(225,29,72,0.18),transparent_65%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 -left-28 size-[18rem] rounded-full bg-[radial-gradient(circle_at_center,rgba(201,162,75,0.16),transparent_65%)]"
      />

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-8 lg:grid-cols-[1.02fr_0.98fr]">
        <div>
          <p className="text-primary text-[0.62rem] font-semibold tracking-[0.24em] uppercase">
            {HERO.eyebrow}
          </p>
          <h1
            id="hero-title"
            className="mt-2 font-[family-name:var(--font-playfair)] text-[clamp(1.9rem,8.4vw,3.15rem)] leading-[1.08] tracking-[-0.01em] text-balance"
          >
            {HERO.title}{' '}
            <span className="text-primary inline-block pr-1 align-baseline font-[family-name:var(--font-great-vibes)] text-[1.2em] leading-[0.9]">
              {HERO.titleAccent}
            </span>{' '}
            {HERO.titleTail}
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
              className="rounded-2xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-5 py-3 text-sm font-semibold text-white shadow-[0_16px_30px_-18px_rgba(225,29,72,0.75)]"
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
              className="relative mx-auto w-[15.5rem] min-[400px]:w-[16.5rem] sm:w-[18rem]"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onFocusCapture={() => setPaused(true)}
              onBlurCapture={() => setPaused(false)}
            >
              {/* Lingkaran cahaya di belakang ponsel, mengikuti warna tema aktif. */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-8 -z-10 rounded-[3rem] blur-2xl"
                style={{
                  background: `radial-gradient(58% 52% at 50% 38%, color-mix(in srgb, ${palette.primary} 30%, transparent), transparent 72%)`,
                }}
              />

              {/* Bingkai ponsel: bezel gelap berkilau tipis, bayangan lembut berlapis. */}
              <div
                data-testid="hero-phone"
                className="relative rounded-[2.35rem] border border-black/15 bg-gradient-to-b from-[#2c2226] via-[#120e10] to-[#261c20] p-[7px] shadow-[0_44px_80px_-38px_rgba(42,31,35,0.6),0_18px_36px_-22px_rgba(42,31,35,0.42)]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[2.35rem] ring-1 ring-white/25 ring-inset"
                />
                <div
                  className="relative flex aspect-[42/75] flex-col overflow-hidden rounded-[1.95rem]"
                  style={{ background: palette.bg, color: palette.onBg }}
                >
                  {/* Cucian warna tema di layar (kontras & saturasi, bukan aset tema). */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `linear-gradient(158deg, ${palette.bg} 0%, color-mix(in srgb, ${palette.accent} 16%, transparent) 58%, color-mix(in srgb, ${palette.primary} 14%, transparent) 100%)`,
                    }}
                  />

                  {/* Lengkung cover: foto mempelai demo atau ilustrasi siluet SVG. */}
                  <div className="relative mx-3.5 mt-3.5 min-h-0 flex-1 overflow-hidden rounded-t-full rounded-b-[1.35rem] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.4),inset_0_-16px_30px_-20px_rgba(0,0,0,0.4)]">
                    {/* Saturasi & kontras pratinjau dinaikkan tipis agar tidak pucat;
                        aset tema sendiri tidak diubah. */}
                    <div className="absolute inset-0 [filter:saturate(1.14)_contrast(1.06)]">
                      {heroPhoto ? (
                        <Image
                          src={heroPhoto}
                          alt=""
                          fill
                          unoptimized
                          priority
                          fetchPriority="high"
                          sizes="(max-width: 640px) 264px, 288px"
                          className="object-cover"
                        />
                      ) : (
                        <HeroCoverArt
                          primary={palette.primary}
                          accent={palette.accent}
                          bg={palette.bg}
                        />
                      )}
                    </div>
                    <HeroSprig color={palette.accent} />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-t-full rounded-b-[1.35rem] ring-1 ring-white/30 ring-inset"
                    />
                  </div>

                  {/* Kartu cover: satu nama pasangan saja, mengikuti input demo. */}
                  <div className="relative mx-3 -mt-7 mb-3 rounded-[1.3rem] bg-white/95 px-3 pt-3 pb-3 text-center shadow-[0_16px_30px_-22px_rgba(42,31,35,0.5)] ring-1 ring-black/5">
                    <p
                      className="text-[0.46rem] font-semibold tracking-[0.24em] uppercase"
                      style={{ color: palette.primary }}
                    >
                      {HERO.preview.kicker}
                    </p>
                    <p
                      data-testid="hero-name-preview"
                      className={cn(
                        'mt-0.5 line-clamp-2 font-[family-name:var(--font-great-vibes)] leading-[1.12] font-normal break-words',
                        nameSizeClass,
                      )}
                      style={{ color: palette.primary }}
                    >
                      {previewBride} &amp; {previewGroom}
                    </p>
                    <p
                      className="mt-0.5 text-[0.46rem] font-medium tracking-[0.14em] uppercase"
                      style={{ color: palette.onBg, opacity: 0.6 }}
                    >
                      {HERO.preview.date}
                    </p>
                  </div>

                  {/* Kilau halus: gloss diagonal tipis, statis agar tidak membebani CPU. */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[linear-gradient(118deg,rgba(255,255,255,0.34)_0%,rgba(255,255,255,0.1)_24%,transparent_44%)]"
                  />
                </div>
              </div>

              <span
                aria-hidden="true"
                className="absolute inset-x-10 -bottom-3 -z-10 h-6 rounded-full bg-black/25 blur-xl"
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
                className="min-h-11 w-full rounded-xl border border-black/15 bg-white px-2.5 text-sm"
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
                className="min-h-11 w-full rounded-xl border border-black/15 bg-white px-2.5 text-sm"
              />
            </div>
            <TrackedLink
              event="create_invitation_click"
              eventProps={{ from: 'hero-demo' }}
              href={onboardingHref}
              data-testid="hero-continue-cta"
              className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#e11d48] px-3 text-xs font-semibold text-white"
            >
              Lanjutkan dengan desain ini
            </TrackedLink>
          </div>
        </div>
      </div>
    </section>
  );
}
