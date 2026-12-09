'use client';

import type { ReactNode } from 'react';
import type { SectionProps, ThemeSections, ThemeTokens } from '@/themes/_core/contract';
import { Particles } from '@/themes/_core/motion/Particles';
import { usePageVisibility } from '@/themes/_core/motion/usePageVisibility';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { formatEventDate } from '@/lib/date';
import { GoldFrame, Spotlight, VelvetCurtain } from '@/themes/_shared/ornaments';
import { Photo, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';

/**
 * Royal Gold — "Tirai Beludru" (docs/19 §7).
 * Ciri: tirai dua panel menyibak, lampu sorot, monogram emas, bingkai emas
 * ganda, kilau menyapu judul (transform-only, tanpa repaint), debu emas.
 */

/**
 * Kilau menyapu judul. Strip gradien bergerak dengan `transform` saja di dalam
 * wadah overflow-hidden — jauh lebih ringan daripada animasi background-position.
 */
function GoldSweep({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-block overflow-hidden">
      {children}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-[linear-gradient(100deg,transparent,var(--c-accent),transparent)] opacity-45 mix-blend-screen motion-safe:animate-[gold-sweep-x_6.5s_ease-in-out_infinite] motion-reduce:hidden"
      />
    </span>
  );
}

/** Pembuka khas: tirai menyibak ke samping + sorot lampu melebar. */
function CurtainOpening({ playing, tokens }: { playing: boolean; tokens: ThemeTokens }) {
  if (!playing) return null;
  return (
    <div
      aria-hidden="true"
      data-testid="opening-curtain"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      <div className="absolute inset-0 bg-[var(--c-bg)]" />
      <Spotlight
        tokens={tokens}
        className="absolute inset-0 size-full motion-safe:animate-[spotlight-open_1800ms_ease-out_both]"
      />
      <div className="absolute inset-y-0 left-0 w-1/2 origin-left motion-safe:animate-[curtain-left-open_1800ms_var(--ease)_both]">
        <VelvetCurtain tokens={tokens} className="size-full" opacity={1} />
      </div>
      <div className="absolute inset-y-0 right-0 w-1/2 origin-right motion-safe:animate-[curtain-right-open_1800ms_var(--ease)_both]">
        <VelvetCurtain tokens={tokens} className="size-full -scale-x-100" opacity={1} />
      </div>
    </div>
  );
}

export function Cover({ data, invitation, guest, coverActions, tokens }: SectionProps<'cover'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];
  const initial = (couple?.bride.name || 'L').slice(0, 1);

  return (
    <section
      id="cover"
      data-testid="cover"
      className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden bg-[var(--c-bg)] px-6 py-9 text-center"
    >
      <Spotlight tokens={tokens} className="absolute inset-0 size-full opacity-70" />
      <VelvetCurtain tokens={tokens} opacity={0.5} className="absolute inset-y-0 left-0 w-10" />
      <VelvetCurtain
        tokens={tokens}
        opacity={0.5}
        className="absolute inset-y-0 right-0 w-10 -scale-x-100"
      />

      <header className="relative z-10 w-full space-y-2">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-[var(--c-accent)]/70">
          <span className="font-display text-lg text-[var(--c-accent)]">{initial}</span>
        </div>
        <p className="text-[0.56rem] tracking-[0.42em] text-[var(--c-muted)] uppercase">
          {data.label || t('cover.invitationOf')}
        </p>
      </header>

      <div className="relative z-10 space-y-2">
        <p className="font-display text-[1.5rem] leading-tight tracking-[0.14em] text-[var(--c-primary)] uppercase">
          <GoldSweep>{couple?.bride.name || 'Mempelai'}</GoldSweep>
        </p>
        <p className="font-script text-xl text-[var(--c-accent)]">&amp;</p>
        <p className="font-display text-[1.5rem] leading-tight tracking-[0.14em] text-[var(--c-primary)] uppercase">
          <GoldSweep>{couple?.groom.name || 'Mempelai'}</GoldSweep>
        </p>
        {mainEvent ? (
          <p className="pt-2 text-[0.6rem] tracking-[0.26em] text-[var(--c-muted)] uppercase">
            {formatEventDate(mainEvent)}
          </p>
        ) : null}
      </div>

      <div className="relative z-10 w-full max-w-[19rem]">
        <div className="relative px-5 py-4">
          <GoldFrame
            tokens={tokens}
            className="pointer-events-none absolute inset-0 size-full"
            opacity={0.55}
          />
          <p className="text-[0.56rem] tracking-[0.34em] text-[var(--c-muted)] uppercase">
            {t('cover.dear')}
          </p>
          <p className="font-display mt-1 text-base">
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
            className="mt-3 min-h-11 w-full rounded-[var(--radius)] bg-[var(--c-primary)] px-5 text-[0.66rem] font-semibold tracking-[0.28em] text-[var(--c-bg)] uppercase"
          >
            {t('cover.open')}
          </button>
        </div>
      </div>

      <CurtainOpening playing={Boolean(coverActions?.isOpening)} tokens={tokens} />
    </section>
  );
}

function Hero({ data, invitation, layout, tokens }: SectionProps<'hero'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];
  const preset = layout ?? 'hero-framed';

  const names = (
    <>
      <p className="font-display text-xl leading-tight tracking-[0.1em] text-[var(--c-primary)] uppercase">
        <GoldSweep>
          {couple?.bride.name || t('couple.brideLabel')} &amp;{' '}
          {couple?.groom.name || t('couple.groomLabel')}
        </GoldSweep>
      </p>
      {data.tagline ? (
        <p className="mt-2 text-[0.64rem] tracking-[0.26em] uppercase opacity-75">{data.tagline}</p>
      ) : null}
      {mainEvent ? (
        <p className="mt-1 text-xs opacity-80">
          {formatEventDate(mainEvent)} · {mainEvent.venue}
        </p>
      ) : null}
    </>
  );

  const photo = (
    <div className="relative">
      <Photo
        src={data.photo}
        alt={t('hero.photoAlt')}
        art="scene"
        aspect={preset === 'hero-arch' ? 'aspect-[3/4]' : 'aspect-[4/5]'}
        rounded={
          preset === 'hero-arch' ? 'rounded-t-[999px] rounded-b-[var(--radius)]' : 'rounded-none'
        }
        monogram={(couple?.bride.name || 'L').slice(0, 1)}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,var(--c-bg)_130%)] opacity-80"
      />
    </div>
  );

  return (
    <Section
      id="hero"
      layout={preset === 'hero-arch' ? 'hero-arch' : 'hero-framed'}
      className="px-6"
    >
      <Reveal>
        <div className="mx-auto w-full max-w-[20rem]">
          <div className="relative p-2">
            <GoldFrame
              tokens={tokens}
              className="pointer-events-none absolute inset-0 size-full"
              opacity={0.6}
            />
            {photo}
          </div>
          <div className="mt-5 text-center">{names}</div>
        </div>
      </Reveal>
    </Section>
  );
}

function Couple({ data, layout, tokens }: SectionProps<'couple'>) {
  const { t } = useLanguage();
  const stacked = (layout ?? 'couple-stacked') === 'couple-stacked';

  const person = (role: string, people: (typeof data)['bride'], delay: number) => (
    <Reveal delay={delay} className="text-center">
      <div className="relative mx-auto w-36 p-1.5">
        <GoldFrame
          tokens={tokens}
          className="pointer-events-none absolute inset-0 size-full"
          opacity={0.5}
        />
        <Photo
          src={people.photo}
          alt={people.full || people.name}
          aspect="aspect-[3/4]"
          rounded="rounded-none"
        />
      </div>
      <p className="mt-3 text-[0.56rem] tracking-[0.3em] text-[var(--c-muted)] uppercase">{role}</p>
      <p className="font-script mt-1 text-2xl leading-tight text-[var(--c-primary)]">
        {people.name}
      </p>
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
          className="mt-2 inline-flex min-h-9 items-center text-[0.68rem] text-[var(--c-accent)] underline underline-offset-4"
        >
          @{people.instagram}
        </a>
      ) : null}
    </Reveal>
  );

  return (
    <Section id="couple" layout={stacked ? 'couple-stacked' : 'couple-side'}>
      <SectionTitle eyebrow={t('couple.eyebrow')} title={t('couple.title')} />
      <div className={stacked ? 'space-y-10' : 'grid grid-cols-2 gap-4'}>
        {person(t('couple.brideLabel'), data.bride, 0)}
        {stacked ? (
          <div className="flex items-center justify-center gap-3">
            <span aria-hidden="true" className="h-px w-12 bg-[var(--c-accent)]/60" />
            <span aria-hidden="true" className="size-1.5 rotate-45 bg-[var(--c-accent)]" />
            <span aria-hidden="true" className="h-px w-12 bg-[var(--c-accent)]/60" />
          </div>
        ) : null}
        {person(t('couple.groomLabel'), data.groom, 0.1)}
      </div>
    </Section>
  );
}

function Gallery({ data, layout }: SectionProps<'gallery'>) {
  const { t } = useLanguage();
  const preset = layout ?? 'gallery-carousel';
  if (data.length === 0) return null;
  const filmstrip = preset === 'gallery-filmstrip';

  return (
    <Section id="gallery" layout={preset}>
      <SectionTitle eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} />
      <ul
        className={
          filmstrip
            ? 'flex snap-x snap-mandatory gap-4 overflow-x-auto border-y-2 border-[var(--c-accent)]/40 px-2 py-3'
            : 'flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2'
        }
      >
        {data.map((item, index) => (
          <li
            key={`${item.url}-${index}`}
            className={
              filmstrip
                ? 'w-[52%] min-w-[52%] shrink-0 snap-center'
                : 'w-[74%] min-w-[74%] shrink-0 snap-center'
            }
          >
            <div className="relative border border-[var(--c-accent)]/45 p-1">
              <Photo
                src={item.url}
                alt={item.alt}
                aspect="aspect-[4/5]"
                rounded="rounded-none"
                art="gallery"
              />
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Closing({ data }: SectionProps<'closing'>) {
  const { t } = useLanguage();
  return (
    <Section id="closing" className="px-6 pb-20 text-center">
      <Reveal>
        <div className="mx-auto max-w-[19rem] rounded-[var(--radius)] border border-[var(--c-accent)]/50 bg-[var(--c-surface)] px-5 py-7">
          <p className="text-sm leading-relaxed">{data.text || t('closing.thanks')}</p>
          <p className="mt-4 text-[0.6rem] tracking-[0.3em] text-[var(--c-muted)] uppercase">
            {data.family}
          </p>
          <p className="font-script mt-1 text-2xl text-[var(--c-primary)]">{data.signature}</p>
        </div>
      </Reveal>
    </Section>
  );
}

export const sections: ThemeSections = {
  cover: Cover,
  hero: Hero,
  couple: Couple,
  gallery: Gallery,
  closing: Closing,
};

/** Ornamen latar: debu emas halus (maks 18 partikel) + vignette panggung. */
export function Decor({ tokens }: { tokens: ThemeTokens }) {
  const visible = usePageVisibility();
  return (
    <div
      className="absolute inset-0"
      style={{ animationPlayState: visible ? undefined : 'paused' }}
      data-tab-hidden={visible ? undefined : 'true'}
    >
      <Spotlight tokens={tokens} opacity={0.35} className="absolute inset-0 size-full" />
      <VelvetCurtain tokens={tokens} opacity={0.12} className="absolute inset-y-0 left-0 w-6" />
      <VelvetCurtain
        tokens={tokens}
        opacity={0.12}
        className="absolute inset-y-0 right-0 w-6 -scale-x-100"
      />
      <Particles preset="sparkles" count={18} className="opacity-45" />
    </div>
  );
}
