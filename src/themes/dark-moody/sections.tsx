'use client';

import type { ReactNode } from 'react';
import type { SectionProps, ThemeSections, ThemeTokens } from '@/themes/_core/contract';
import { usePageVisibility } from '@/themes/_core/motion/usePageVisibility';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { formatEventDate } from '@/lib/date';
import { FilmStrip, GrainOverlay, Spotlight } from '@/themes/_shared/ornaments';
import { Photo, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';

/**
 * Dark Moody — "Sinematik Gelap" (docs/19 §8).
 * Ciri: layar gelap, sorot melebar saat dibuka (transform + opacity saja),
 * film grain, judul kapital raksasa, strip film, kontras tinggi.
 * Efek berat (grain) memakai pola ubin; sorot memakai gradient statis.
 */

/** Pembuka khas: sorot melebar dari tengah lalu menyingkap foto. */
function SpotlightOpening({ playing, tokens }: { playing: boolean; tokens: ThemeTokens }) {
  if (!playing) return null;
  return (
    <div
      aria-hidden="true"
      data-testid="opening-spotlight"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden bg-[var(--c-bg)]"
    >
      <Spotlight
        tokens={tokens}
        className="absolute inset-0 size-full motion-safe:animate-[spotlight-open_1500ms_ease-out_both]"
      />
      <div className="absolute inset-0 bg-[var(--c-bg)] motion-safe:animate-[fade-up-out_1500ms_ease-in_both]" />
    </div>
  );
}

/** Judul kapital raksasa dengan mask-reveal ringan (opacity + translate). */
function BigTitle({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={`font-display text-[2rem] leading-[0.95] tracking-[0.02em] text-balance uppercase ${className}`}
    >
      {children}
    </p>
  );
}

export function Cover({ data, invitation, guest, coverActions, tokens }: SectionProps<'cover'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];

  return (
    <section
      id="cover"
      data-testid="cover"
      className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden bg-[var(--c-bg)] px-6 py-9 text-center"
    >
      <Spotlight tokens={tokens} className="absolute inset-0 size-full opacity-80" />
      <GrainOverlay className="pointer-events-none absolute inset-0 size-full" opacity={0.07} />

      <header className="relative z-10 w-full">
        <FilmStrip tokens={tokens} opacity={0.6} className="mx-auto h-4 w-40" />
        <p className="mt-3 text-[0.56rem] tracking-[0.46em] text-[var(--c-muted)] uppercase">
          {data.label || t('cover.invitationOf')}
        </p>
      </header>

      <div className="relative z-10 space-y-3">
        <BigTitle className="text-[var(--c-text)]">{couple?.bride.name || 'Mempelai'}</BigTitle>
        <p className="text-[0.6rem] tracking-[0.5em] text-[var(--c-primary)] uppercase">
          {t('cover.invitationOf')}
        </p>
        <BigTitle className="text-[var(--c-text)]">{couple?.groom.name || 'Mempelai'}</BigTitle>
        {mainEvent ? (
          <p className="pt-2 text-[0.6rem] tracking-[0.3em] text-[var(--c-muted)] uppercase">
            {formatEventDate(mainEvent)}
          </p>
        ) : null}
      </div>

      <div className="relative z-10 w-full max-w-[19rem] border border-[var(--c-text)]/20 bg-[color-mix(in_oklab,var(--c-surface)_85%,transparent)] px-5 py-4 backdrop-blur-sm">
        <p className="text-[0.56rem] tracking-[0.34em] text-[var(--c-muted)] uppercase">
          {t('cover.dear')}
        </p>
        <p className="mt-1 text-base font-medium">
          {coverActions?.guestName || guest?.name || 'Tamu Undangan'}
        </p>
        <p className="text-[0.6rem] text-[var(--c-muted)]">
          {coverActions?.guestSalutation || guest?.salutation || 'Bapak/Ibu/Saudara/i'} ·{' '}
          {t('cover.atPlace')}
        </p>
        <button
          type="button"
          data-testid="open-invitation"
          onClick={coverActions?.onOpen}
          className="mt-3 min-h-11 w-full bg-[var(--c-text)] px-5 text-[0.66rem] font-semibold tracking-[0.3em] text-[var(--c-bg)] uppercase"
        >
          {t('cover.open')}
        </button>
      </div>

      <SpotlightOpening playing={Boolean(coverActions?.isOpening)} tokens={tokens} />
    </section>
  );
}

function Hero({ data, invitation, layout, tokens }: SectionProps<'hero'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];
  const preset = layout ?? 'hero-full';

  const names = (
    <>
      <BigTitle className="text-[var(--c-text)]">
        {couple?.bride.name || t('couple.brideLabel')} &amp;{' '}
        {couple?.groom.name || t('couple.groomLabel')}
      </BigTitle>
      {data.tagline ? (
        <p className="mt-2 text-[0.62rem] tracking-[0.3em] text-[var(--c-muted)] uppercase">
          {data.tagline}
        </p>
      ) : null}
      {mainEvent ? (
        <p className="mt-1 text-xs text-[var(--c-muted)]">
          {formatEventDate(mainEvent)} · {mainEvent.venue}
        </p>
      ) : null}
    </>
  );

  if (preset === 'hero-split') {
    return (
      <Section id="hero" layout="hero-split" className="px-6">
        <Reveal>
          <div className="text-center">{names}</div>
        </Reveal>
        <div className="mt-6">
          <div className="relative">
            <Photo
              src={data.photo}
              alt={t('hero.photoAlt')}
              art="scene"
              aspect="aspect-[4/5]"
              rounded="rounded-none"
              monogram={(couple?.bride.name || 'L').slice(0, 1)}
            />
            <GrainOverlay
              className="pointer-events-none absolute inset-0 size-full"
              opacity={0.08}
            />
          </div>
        </div>
      </Section>
    );
  }

  return (
    <Section id="hero" layout="hero-full" className="px-0 py-0">
      <div className="relative h-[64vh] min-h-[380px] w-full overflow-hidden">
        <Photo
          src={data.photo}
          alt={t('hero.photoAlt')}
          art="scene"
          aspect="h-full"
          rounded="rounded-none"
          monogram={(couple?.bride.name || 'L').slice(0, 1)}
          className="h-full grayscale-[0.35]"
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,var(--c-bg)_8%,color-mix(in_oklab,var(--c-bg)_45%,transparent)_55%,transparent)]" />
        <GrainOverlay className="pointer-events-none absolute inset-0 size-full" opacity={0.09} />
        <div className="absolute inset-x-0 bottom-6 px-6 text-center">
          <Reveal>{names}</Reveal>
        </div>
      </div>
      <FilmStrip tokens={tokens} opacity={0.35} className="h-4 w-full" />
    </Section>
  );
}

function Quote({ data }: SectionProps<'quote'>) {
  if (!data.text && !data.arabic) return null;
  return (
    <Section id="quote" className="px-6">
      <Reveal>
        <div className="mx-auto max-w-[22rem] text-center">
          {data.arabic ? (
            <p dir="rtl" lang="ar" className="text-base leading-loose text-[var(--c-muted)]">
              {data.arabic}
            </p>
          ) : null}
          <p className="font-display text-lg leading-relaxed text-[var(--c-text)] italic">
            “{data.text}”
          </p>
          {data.source ? (
            <p className="mt-3 text-[0.6rem] tracking-[0.3em] text-[var(--c-muted)] uppercase">
              {data.source}
            </p>
          ) : null}
        </div>
      </Reveal>
    </Section>
  );
}

function Couple({ data, layout }: SectionProps<'couple'>) {
  const { t } = useLanguage();
  const carousel = (layout ?? 'couple-carousel') === 'couple-carousel';

  const person = (role: string, people: (typeof data)['bride'], delay: number) => (
    <Reveal delay={delay} className="text-left">
      <div className="relative">
        <Photo
          src={people.photo}
          alt={people.full || people.name}
          aspect="aspect-[4/5]"
          rounded="rounded-none"
        />
        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,var(--c-bg)_2%,transparent_60%)]" />
      </div>
      <p className="mt-3 text-[0.55rem] tracking-[0.36em] text-[var(--c-muted)] uppercase">
        {role}
      </p>
      <BigTitle className="mt-1 text-[1.4rem] text-[var(--c-text)]">{people.name}</BigTitle>
      <p className="text-[0.72rem] font-medium">{people.full}</p>
      {people.birthOrder ? <p className="text-[0.68rem] opacity-70">{people.birthOrder}</p> : null}
      <p className="mt-1 text-[0.68rem] leading-relaxed opacity-75">
        {people.father ? `Putra/Putri dari ${people.father}` : ''}
        {people.mother ? ` & ${people.mother}` : ''}
      </p>
      {people.instagram ? (
        <a
          href={`https://instagram.com/${people.instagram}`}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-2 inline-flex min-h-9 items-center text-[0.68rem] text-[var(--c-primary)] underline underline-offset-4"
        >
          @{people.instagram}
        </a>
      ) : null}
    </Reveal>
  );

  return (
    <Section id="couple" layout={carousel ? 'couple-carousel' : 'couple-side'}>
      <SectionTitle eyebrow={t('couple.eyebrow')} title={t('couple.title')} />
      {carousel ? (
        <ul className="flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto pb-2">
          <li className="w-[82%] min-w-[82%] shrink-0 snap-center border border-[var(--c-text)]/12 p-4">
            {person(t('couple.brideLabel'), data.bride, 0)}
          </li>
          <li className="w-[82%] min-w-[82%] shrink-0 snap-center border border-[var(--c-text)]/12 p-4">
            {person(t('couple.groomLabel'), data.groom, 0.1)}
          </li>
        </ul>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {person(t('couple.brideLabel'), data.bride, 0)}
          {person(t('couple.groomLabel'), data.groom, 0.1)}
        </div>
      )}
    </Section>
  );
}

function Closing({ data, tokens }: SectionProps<'closing'>) {
  const { t } = useLanguage();
  return (
    <Section id="closing" className="px-6 pb-20 text-center">
      <Reveal>
        <FilmStrip tokens={tokens} opacity={0.3} className="mx-auto h-4 w-32" />
        <p className="mt-4 text-sm leading-relaxed text-[var(--c-muted)]">
          {data.text || t('closing.thanks')}
        </p>
        <p className="mt-4 text-[0.6rem] tracking-[0.32em] text-[var(--c-muted)] uppercase">
          {data.family}
        </p>
        <BigTitle className="mt-1 text-[1.6rem] text-[var(--c-primary)]">{data.signature}</BigTitle>
      </Reveal>
    </Section>
  );
}

export const sections: ThemeSections = {
  cover: Cover,
  hero: Hero,
  quote: Quote,
  couple: Couple,
  closing: Closing,
};

/** Ornamen latar: grain halus + sorot diam (tanpa loop) — dijeda saat tab tersembunyi. */
export function Decor({ tokens }: { tokens: ThemeTokens }) {
  const visible = usePageVisibility();
  return (
    <div
      className="absolute inset-0"
      style={{ animationPlayState: visible ? undefined : 'paused' }}
      data-tab-hidden={visible ? undefined : 'true'}
    >
      <Spotlight tokens={tokens} opacity={0.28} className="absolute inset-0 size-full" />
      <GrainOverlay className="pointer-events-none absolute inset-0 size-full" opacity={0.05} />
    </div>
  );
}
