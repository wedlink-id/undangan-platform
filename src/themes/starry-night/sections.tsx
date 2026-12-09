'use client';

import type { SectionProps, ThemeSections, ThemeTokens } from '@/themes/_core/contract';
import { Particles } from '@/themes/_core/motion/Particles';
import { usePageVisibility } from '@/themes/_core/motion/usePageVisibility';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { formatEventDate } from '@/lib/date';
import { CrescentStar } from '@/themes/_shared/ornaments';
import { Photo, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';

/**
 * Starry Night — "Langit Bintang" (docs/19 §10).
 * Ciri: langit gelap, bintang canvas (jumlah terbatas, turun otomatis di
 * perangkat lemah lewat useMotionLevel), bulan sabit, panel kaca tipis,
 * nama dengan glow lembut. Intensitas high.
 */

/** Pembuka khas: kamera "menembus" bintang (zoom + fade, transform saja). */
function StarZoom({ playing }: { playing: boolean }) {
  if (!playing) return null;
  return (
    <div
      aria-hidden="true"
      data-testid="opening-starzoom"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden bg-[var(--c-bg)]"
    >
      {[0.7, 1, 1.35].map((scale, index) => (
        <div
          key={scale}
          className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_45%,var(--c-primary)_0%,transparent_60%)] opacity-25 motion-safe:animate-[star-zoom_2000ms_ease-in_both]"
          style={{ animationDelay: `${index * 140}ms`, transform: `scale(${scale})` }}
        />
      ))}
      <div className="absolute inset-0 bg-[var(--c-bg)] motion-safe:animate-[fade-up-out_2000ms_ease-in_both]" />
    </div>
  );
}

/** Glow tipis untuk nama (text-shadow statis, tanpa animasi per frame). */
const glow = { textShadow: '0 0 18px color-mix(in oklab, var(--c-accent) 45%, transparent)' };

export function Cover({ data, invitation, guest, coverActions, tokens }: SectionProps<'cover'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];

  return (
    <section
      id="cover"
      data-testid="cover"
      className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden bg-[radial-gradient(ellipse_at_50%_20%,color-mix(in_oklab,var(--c-surface)_92%,var(--c-bg)),var(--c-bg))] px-6 py-9 text-center"
    >
      <Particles preset="stars" count={26} className="opacity-70" />

      <header className="relative z-10 w-full">
        <CrescentStar tokens={tokens} className="mx-auto size-10" opacity={0.9} />
        <p className="mt-2 text-[0.56rem] tracking-[0.44em] text-[var(--c-muted)] uppercase">
          {data.label || t('cover.invitationOf')}
        </p>
      </header>

      <div className="relative z-10 space-y-2">
        <p
          className="font-display text-[2rem] leading-[1.05] tracking-[0.02em] text-[var(--c-primary)]"
          style={glow}
        >
          {couple?.bride.name || 'Mempelai'}
        </p>
        <p className="font-script text-lg text-[var(--c-accent)]">&amp;</p>
        <p
          className="font-display text-[2rem] leading-[1.05] tracking-[0.02em] text-[var(--c-primary)]"
          style={glow}
        >
          {couple?.groom.name || 'Mempelai'}
        </p>
        {mainEvent ? (
          <p className="pt-2 text-[0.6rem] tracking-[0.28em] text-[var(--c-muted)] uppercase">
            {formatEventDate(mainEvent)}
          </p>
        ) : null}
      </div>

      <div className="relative z-10 w-full max-w-[19rem] rounded-[var(--radius)] border border-[var(--c-text)]/15 bg-[color-mix(in_oklab,var(--c-surface)_70%,transparent)] px-5 py-4 backdrop-blur-sm">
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
          className="mt-3 min-h-11 w-full rounded-[var(--radius)] bg-[var(--c-primary)] px-5 text-[0.66rem] font-semibold tracking-[0.26em] text-[var(--c-bg)] uppercase"
        >
          {t('cover.open')}
        </button>
      </div>

      <StarZoom playing={Boolean(coverActions?.isOpening)} />
    </section>
  );
}

function Hero({ data, invitation, layout, tokens }: SectionProps<'hero'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];
  const preset = layout ?? 'hero-arch';

  const names = (
    <>
      <p
        className="font-display text-2xl leading-tight text-[var(--c-primary)]"
        style={{ textShadow: '0 0 14px color-mix(in oklab, var(--c-accent) 35%, transparent)' }}
      >
        {couple?.bride.name || t('couple.brideLabel')} &amp;{' '}
        {couple?.groom.name || t('couple.groomLabel')}
      </p>
      {data.tagline ? (
        <p className="mt-2 text-[0.62rem] tracking-[0.26em] text-[var(--c-muted)] uppercase">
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

  if (preset === 'hero-full') {
    return (
      <Section id="hero" layout="hero-full" className="px-0 py-0">
        <div className="relative h-[60vh] min-h-[360px] w-full overflow-hidden">
          <Photo
            src={data.photo}
            alt={t('hero.photoAlt')}
            art="scene"
            aspect="h-full"
            rounded="rounded-none"
            monogram={(couple?.bride.name || 'L').slice(0, 1)}
            className="h-full"
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_top,var(--c-bg)_6%,transparent_65%)]" />
          <Particles preset="stars" count={18} className="opacity-60" />
        </div>
        <div className="-mt-12 px-6 pb-3 text-center">
          <Reveal>{names}</Reveal>
        </div>
      </Section>
    );
  }

  return (
    <Section id="hero" layout="hero-arch" className="px-6">
      <Reveal>
        <div className="mx-auto w-full max-w-[19rem]">
          <div className="relative rounded-full border border-[var(--c-accent)]/50 p-2">
            <div className="overflow-hidden rounded-full">
              <Photo
                src={data.photo}
                alt={t('hero.photoAlt')}
                art="scene"
                aspect="aspect-square"
                rounded="rounded-none"
                monogram={(couple?.bride.name || 'L').slice(0, 1)}
              />
            </div>
            <CrescentStar
              tokens={tokens}
              opacity={0.8}
              className="absolute -top-3 right-2 size-8 rotate-12"
            />
          </div>
          <div className="mt-5 text-center">{names}</div>
        </div>
      </Reveal>
    </Section>
  );
}

function Couple({ data, layout }: SectionProps<'couple'>) {
  const { t } = useLanguage();
  const carousel = (layout ?? 'couple-carousel') === 'couple-carousel';

  const person = (role: string, people: (typeof data)['bride']) => (
    <div className="rounded-[calc(var(--radius)+6px)] border border-[var(--c-text)]/12 bg-[color-mix(in_oklab,var(--c-surface)_65%,transparent)] p-4 text-center backdrop-blur-sm">
      <div className="mx-auto w-32 overflow-hidden rounded-full border border-[var(--c-accent)]/40">
        <Photo
          src={people.photo}
          alt={people.full || people.name}
          aspect="aspect-square"
          rounded="rounded-none"
        />
      </div>
      <p className="mt-3 text-[0.55rem] tracking-[0.32em] text-[var(--c-muted)] uppercase">
        {role}
      </p>
      <p className="font-display mt-1 text-lg text-[var(--c-primary)]">{people.name}</p>
      <p className="text-[0.72rem] font-medium">{people.full}</p>
      {people.father || people.mother ? (
        <p className="mt-1 text-[0.66rem] leading-relaxed text-[var(--c-muted)]">
          {[people.father, people.mother].filter(Boolean).join(' & ')}
        </p>
      ) : null}
    </div>
  );

  return (
    <Section id="couple" layout={carousel ? 'couple-carousel' : 'couple-stacked'}>
      <SectionTitle eyebrow={t('couple.eyebrow')} title={t('couple.title')} />
      {carousel ? (
        <ul className="flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto pb-2">
          <li className="w-[80%] min-w-[80%] shrink-0 snap-center">
            {person(t('couple.brideLabel'), data.bride)}
          </li>
          <li className="w-[80%] min-w-[80%] shrink-0 snap-center">
            {person(t('couple.groomLabel'), data.groom)}
          </li>
        </ul>
      ) : (
        <div className="space-y-4">
          {person(t('couple.brideLabel'), data.bride)}
          {person(t('couple.groomLabel'), data.groom)}
        </div>
      )}
    </Section>
  );
}

function Gallery({ data, layout }: SectionProps<'gallery'>) {
  const { t } = useLanguage();
  const preset = layout ?? 'gallery-masonry';
  if (data.length === 0) return null;

  return (
    <Section id="gallery" layout={preset}>
      <SectionTitle eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} />
      <div
        className={
          preset === 'gallery-carousel'
            ? 'flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2'
            : 'columns-2 gap-3 [&>*]:mb-3'
        }
      >
        {data.map((item, index) => (
          <Reveal
            key={`${item.url}-${index}`}
            delay={index * 0.04}
            className={
              preset === 'gallery-carousel' ? 'w-[66%] min-w-[66%] shrink-0 snap-center' : undefined
            }
          >
            <div className="overflow-hidden rounded-[var(--radius)] border border-[var(--c-accent)]/30">
              <Photo
                src={item.url}
                alt={item.alt}
                aspect="aspect-[4/5]"
                rounded="rounded-none"
                art="gallery"
              />
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

export const sections: ThemeSections = {
  cover: Cover,
  hero: Hero,
  couple: Couple,
  gallery: Gallery,
};

/** Ornamen latar: bintang canvas (maks 26) + kilau; dijeda saat tab disembunyikan. */
export function Decor({ tokens }: { tokens: ThemeTokens }) {
  const visible = usePageVisibility();
  return (
    <div
      className="absolute inset-0"
      style={{ animationPlayState: visible ? undefined : 'paused' }}
      data-tab-hidden={visible ? undefined : 'true'}
    >
      <Particles preset="stars" count={24} className="opacity-45" />
      <CrescentStar
        tokens={tokens}
        opacity={0.12}
        className="absolute -top-6 -right-8 size-40 motion-safe:animate-[float-slow_12s_ease-in-out_infinite_alternate]"
      />
    </div>
  );
}
