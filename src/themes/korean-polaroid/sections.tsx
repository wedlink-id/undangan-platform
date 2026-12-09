'use client';

import type { SectionProps, ThemeSections, ThemeTokens } from '@/themes/_core/contract';
import { usePageVisibility } from '@/themes/_core/motion/usePageVisibility';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { formatEventDate } from '@/lib/date';
import { PolaroidStack } from '@/themes/_shared/ornaments';
import { Photo, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';

/**
 * Korean Polaroid — "Studio Polaroid" (docs/19 §9).
 * Ciri: studio bersih, foto polaroid miring, caption tulisan tangan, stiker
 * kecil, kartu yang "bernapas" saat disentuh. Intensitas medium.
 */

/** Bingkai polaroid: foto + bingkai putih tebal + caption script. */
function PolaroidCard({
  src,
  alt,
  caption,
  tilt = -3,
  art,
  className = '',
  priority = false,
}: {
  src?: string;
  alt: string;
  caption?: string;
  tilt?: number;
  art?: 'portrait' | 'scene' | 'gallery';
  className?: string;
  priority?: boolean;
}) {
  return (
    <figure
      className={`relative bg-[var(--c-surface)] p-2.5 pb-7 shadow-[0_18px_36px_-24px_rgba(0,0,0,0.55)] motion-safe:transition-transform motion-safe:duration-500 motion-safe:hover:-translate-y-1 ${className}`}
      style={{ rotate: `${tilt}deg` }}
    >
      <Photo
        src={src}
        alt={alt}
        aspect="aspect-[4/5]"
        art={art}
        rounded="rounded-none"
        priority={priority}
      />
      {caption ? (
        <figcaption className="font-script absolute inset-x-2 bottom-1.5 truncate text-center text-sm text-[var(--c-text)]/80">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

/** Pembuka khas: lima polaroid berjatuhan lalu menumpuk. */
function PolaroidDrop({ playing }: { playing: boolean }) {
  if (!playing) return null;
  return (
    <div
      aria-hidden="true"
      data-testid="opening-polaroid"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden bg-[var(--c-bg)]"
    >
      {[0, 1, 2, 3, 4].map((index) => (
        <div
          key={index}
          className="absolute top-1/2 left-1/2 h-40 w-32 -translate-x-1/2 -translate-y-1/2 border border-black/10 bg-[var(--c-surface)] shadow-lg motion-safe:animate-[polaroid-drop_1400ms_var(--ease)_both]"
          style={{
            animationDelay: `${index * 120}ms`,
            transform: `translate(-50%, -50%) rotate(${(index - 2) * 7}deg)`,
          }}
        />
      ))}
    </div>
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
      <PolaroidStack
        tokens={tokens}
        opacity={0.22}
        className="pointer-events-none absolute -top-6 -right-10 size-52 rotate-6"
      />

      <header className="relative z-10 w-full">
        <p className="text-[0.56rem] tracking-[0.44em] text-[var(--c-muted)] uppercase">
          {data.label || t('cover.invitationOf')}
        </p>
      </header>

      <div className="relative z-10 w-full max-w-[19rem]">
        <PolaroidCard
          src={data.backgroundImage || invitation?.content.hero.photo}
          alt={couple?.bride.name || 'Mempelai'}
          caption={`${couple?.bride.name || 'Laras'} & ${couple?.groom.name || 'Bima'}`}
          tilt={-3}
          priority
        />
      </div>

      <div className="relative z-10 space-y-1">
        <p className="text-[0.62rem] tracking-[0.3em] text-[var(--c-muted)] uppercase">
          {mainEvent ? formatEventDate(mainEvent) : t('hero.taglineFallback')}
        </p>
        <p className="text-[0.56rem] tracking-[0.34em] text-[var(--c-muted)] uppercase">
          {t('cover.dear')}
        </p>
        <p className="text-sm font-semibold">
          {coverActions?.guestName || guest?.name || 'Tamu Undangan'}
        </p>
        <button
          type="button"
          data-testid="open-invitation"
          onClick={coverActions?.onOpen}
          className="mt-2 min-h-11 w-full rounded-full bg-[var(--c-primary)] px-5 text-[0.66rem] font-semibold tracking-[0.24em] text-[var(--c-surface)] uppercase"
        >
          {t('cover.open')}
        </button>
      </div>

      <PolaroidDrop playing={Boolean(coverActions?.isOpening)} />
    </section>
  );
}

function Hero({ data, invitation, layout }: SectionProps<'hero'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];
  const preset = layout ?? 'hero-split';

  const names = (
    <>
      <p className="font-display text-xl leading-tight tracking-[0.06em] text-[var(--c-text)]">
        {couple?.bride.name || t('couple.brideLabel')} &amp;{' '}
        {couple?.groom.name || t('couple.groomLabel')}
      </p>
      {data.tagline ? (
        <p className="mt-1.5 text-[0.62rem] tracking-[0.24em] text-[var(--c-muted)] uppercase">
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

  if (preset === 'hero-framed') {
    return (
      <Section id="hero" layout="hero-framed" className="px-6">
        <Reveal>
          <div className="mx-auto w-full max-w-[19rem]">
            <PolaroidCard
              src={data.photo}
              alt={t('hero.photoAlt')}
              art="scene"
              caption="our day"
              tilt={-2}
            />
            <div className="mt-5 text-center">{names}</div>
          </div>
        </Reveal>
      </Section>
    );
  }

  return (
    <Section id="hero" layout="hero-split" className="px-6">
      <Reveal>
        <div className="text-center">{names}</div>
      </Reveal>
      <div className="mt-6">
        <PolaroidCard
          src={data.photo}
          alt={t('hero.photoAlt')}
          art="scene"
          caption="studio · 2027"
          tilt={2}
        />
      </div>
    </Section>
  );
}

function Couple({ data, layout }: SectionProps<'couple'>) {
  const { t } = useLanguage();
  const carousel = (layout ?? 'couple-carousel') === 'couple-carousel';

  const person = (role: string, people: (typeof data)['bride'], tilt: number) => (
    <div className="text-center">
      <PolaroidCard
        src={people.photo}
        alt={people.full || people.name}
        caption={people.name}
        tilt={tilt}
      />
      <p className="mt-3 text-[0.55rem] tracking-[0.32em] text-[var(--c-muted)] uppercase">
        {role}
      </p>
      <p className="text-[0.72rem] font-medium">{people.full}</p>
      {people.father || people.mother ? (
        <p className="mt-1 text-[0.66rem] leading-relaxed text-[var(--c-muted)]">
          {[people.father, people.mother].filter(Boolean).join(' & ')}
        </p>
      ) : null}
    </div>
  );

  return (
    <Section id="couple" layout={carousel ? 'couple-carousel' : 'couple-side'}>
      <SectionTitle eyebrow={t('couple.eyebrow')} title={t('couple.title')} />
      {carousel ? (
        <ul className="flex snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto pb-2">
          <li className="w-[74%] min-w-[74%] shrink-0 snap-center">
            {person(t('couple.brideLabel'), data.bride, -3)}
          </li>
          <li className="w-[74%] min-w-[74%] shrink-0 snap-center">
            {person(t('couple.groomLabel'), data.groom, 3)}
          </li>
        </ul>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {person(t('couple.brideLabel'), data.bride, -2)}
          {person(t('couple.groomLabel'), data.groom, 2)}
        </div>
      )}
    </Section>
  );
}

function Gallery({ data, layout }: SectionProps<'gallery'>) {
  const { t } = useLanguage();
  const preset = layout ?? 'gallery-carousel';
  if (data.length === 0) return null;
  const carousel = preset === 'gallery-carousel';

  return (
    <Section id="gallery" layout={preset}>
      <SectionTitle eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} />
      <div
        className={
          carousel
            ? 'flex snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto pb-2'
            : 'grid grid-cols-2 gap-4'
        }
      >
        {data.map((item, index) => (
          <Reveal
            key={`${item.url}-${index}`}
            delay={index * 0.04}
            className={carousel ? 'w-[62%] min-w-[62%] shrink-0 snap-center' : undefined}
          >
            <PolaroidCard
              src={item.url}
              alt={item.alt || t('gallery.eyebrow')}
              caption={`#${String(index + 1).padStart(2, '0')}`}
              tilt={index % 2 === 0 ? -2.5 : 2.5}
            />
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

function Closing({ data }: SectionProps<'closing'>) {
  const { t } = useLanguage();
  return (
    <Section id="closing" className="px-6 pb-20 text-center">
      <Reveal>
        <p className="text-sm leading-relaxed text-[var(--c-muted)]">
          {data.text || t('closing.thanks')}
        </p>
        <p className="font-script mt-4 text-2xl text-[var(--c-primary)]">{data.signature}</p>
        <p className="mt-1 text-[0.6rem] tracking-[0.28em] text-[var(--c-muted)] uppercase">
          {data.family}
        </p>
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

/** Ornamen latar: tumpukan polaroid samar; animasi dijeda saat tab tersembunyi. */
export function Decor({ tokens }: { tokens: ThemeTokens }) {
  const visible = usePageVisibility();
  return (
    <div
      className="absolute inset-0"
      style={{ animationPlayState: visible ? undefined : 'paused' }}
      data-tab-hidden={visible ? undefined : 'true'}
    >
      <PolaroidStack
        tokens={tokens}
        opacity={0.07}
        className="absolute top-24 -right-10 size-48 rotate-6 motion-safe:animate-[float-slow_9s_ease-in-out_infinite_alternate]"
      />
      <PolaroidStack
        tokens={tokens}
        opacity={0.06}
        className="absolute top-[58%] -left-12 size-44 -rotate-6 motion-safe:animate-[float-slow_11s_ease-in-out_infinite_alternate-reverse]"
      />
    </div>
  );
}
