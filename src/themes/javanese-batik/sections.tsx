'use client';

import type { SectionProps, ThemeSections, ThemeTokens } from '@/themes/_core/contract';
import { OpeningGate } from '@/themes/_core/openings/OpeningGate';
import { Particles } from '@/themes/_core/motion/Particles';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { formatEventDate } from '@/lib/date';
import { BatikKawung, BatikParang, Carving, Gunungan } from '@/themes/_shared/ornaments';
import { Photo, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';

/**
 * Javanese Batik — "Gebyok & Batik" (docs/19 §5).
 * Ciri: pintu gebyok berukir yang membelah, gunungan wayang di puncak,
 * tepi batik parang/kawung, ukiran yang "tumbuh" (stroke draw), warna soga.
 */

/** Bingkai gebyok: garis ganda ukir + puncak gunungan. */
function GebyokFrame({ tokens, className = '' }: { tokens: ThemeTokens; className?: string }) {
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`}>
      <span className="absolute inset-x-0 top-0 h-1 bg-[var(--c-accent)]/70" />
      <span className="absolute inset-x-0 bottom-0 h-1 bg-[var(--c-accent)]/70" />
      <Carving tokens={tokens} opacity={0.25} className="absolute -top-2 -left-3 size-16" />
      <Carving
        tokens={tokens}
        opacity={0.25}
        className="absolute -top-2 -right-3 size-16 -scale-x-100"
      />
    </span>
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
      <BatikParang
        tokens={tokens}
        opacity={0.16}
        className="pointer-events-none absolute inset-0 size-full"
      />
      <BatikKawung
        tokens={tokens}
        opacity={0.1}
        className="pointer-events-none absolute inset-0 size-full"
      />

      <header className="relative z-10 w-full">
        <Gunungan tokens={tokens} opacity={0.85} className="mx-auto h-16 w-12" />
        <p className="mt-2 text-[0.56rem] tracking-[0.4em] text-[var(--c-muted)] uppercase">
          {data.label || t('cover.invitationOf')}
        </p>
      </header>

      <div className="relative z-10 space-y-2">
        <p className="font-script text-3xl leading-none text-[var(--c-primary)]">
          {couple?.bride.name || 'Mempelai'}
        </p>
        <p className="font-display text-sm tracking-[0.4em] text-[var(--c-accent)] uppercase">
          lan
        </p>
        <p className="font-script text-3xl leading-none text-[var(--c-primary)]">
          {couple?.groom.name || 'Mempelai'}
        </p>
        {mainEvent ? (
          <p className="pt-1 text-[0.6rem] tracking-[0.26em] text-[var(--c-muted)] uppercase">
            {formatEventDate(mainEvent)}
          </p>
        ) : null}
      </div>

      <div className="relative z-10 w-full max-w-[19rem] rounded-[var(--radius)] border border-[var(--c-accent)]/60 bg-[var(--c-surface)]/95 px-5 py-4">
        <GebyokFrame tokens={tokens} />
        {coverActions?.showGuestName !== false ? (
          <div data-testid="cover-guest-name">
            <p className="text-[0.56rem] tracking-[0.34em] text-[var(--c-muted)] uppercase">
              {t('cover.dear')}
            </p>
            <p className="font-display mt-1 text-base">
              {coverActions?.guestName || guest?.name || 'Tamu Undangan'}
            </p>
          </div>
        ) : null}
        <p className="text-[0.6rem] text-[var(--c-muted)]">
          {coverActions?.guestSalutation || guest?.salutation || 'Bapak/Ibu/Saudara/i'} ·{' '}
          {t('cover.atPlace')}
        </p>
        <button
          type="button"
          data-testid="open-invitation"
          onClick={coverActions?.onOpen}
          className="mt-3 min-h-11 w-full rounded-[var(--radius)] bg-[var(--c-primary)] px-5 text-[0.66rem] font-semibold tracking-[0.28em] text-[var(--c-surface)] uppercase"
        >
          {t('cover.open')}
        </button>
      </div>

      <OpeningGate type="door" isPlaying={Boolean(coverActions?.isOpening)} durationMs={1600} />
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
      <p className="font-script text-4xl leading-none text-[var(--c-primary)]">
        {couple?.bride.name || t('couple.brideLabel')} &amp;{' '}
        {couple?.groom.name || t('couple.groomLabel')}
      </p>
      {data.tagline ? (
        <p className="mt-2 text-[0.64rem] tracking-[0.28em] uppercase opacity-70">{data.tagline}</p>
      ) : null}
      {mainEvent ? (
        <p className="mt-1 text-xs opacity-80">
          {formatEventDate(mainEvent)} · {mainEvent.venue}
        </p>
      ) : null}
    </>
  );

  if (preset === 'hero-framed') {
    return (
      <Section id="hero" layout="hero-framed" className="px-6">
        <Reveal>
          <div className="relative mx-auto w-full max-w-[21rem]">
            <div className="overflow-hidden rounded-t-[999px] rounded-b-[var(--radius)] border-2 border-[var(--c-accent)]/60">
              <Photo
                src={data.photo}
                alt={t('hero.photoAlt')}
                art="scene"
                aspect="aspect-[3/4]"
                rounded="rounded-none"
                monogram={(couple?.bride.name || 'L').slice(0, 1)}
              />
            </div>
            <div className="mt-5 text-center">{names}</div>
          </div>
        </Reveal>
      </Section>
    );
  }

  return (
    <Section id="hero" layout="hero-full" className="px-0 py-0">
      <div className="relative h-[60vh] min-h-[380px] w-full overflow-hidden">
        <Photo
          src={data.photo}
          alt={t('hero.photoAlt')}
          art="scene"
          aspect="h-full"
          rounded="rounded-none"
          monogram={(couple?.bride.name || 'L').slice(0, 1)}
          className="h-full"
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_oklab,var(--c-bg)_96%,transparent),transparent_58%)]" />
        <BatikParang
          tokens={tokens}
          opacity={0.14}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full"
        />
      </div>
      <div className="-mt-12 px-6 pb-4 text-center">
        <Reveal>{names}</Reveal>
      </div>
    </Section>
  );
}

function Quote({ data, tokens }: SectionProps<'quote'>) {
  if (!data.text && !data.arabic) return null;
  return (
    <Section id="quote" className="px-6">
      <Reveal>
        <div className="relative overflow-hidden rounded-[var(--radius)] border border-[var(--c-accent)]/50 bg-[var(--c-surface)] px-5 py-8 text-center">
          <BatikKawung tokens={tokens} opacity={0.12} className="absolute inset-0 size-full" />
          <div className="relative">
            <Carving tokens={tokens} opacity={0.3} className="mx-auto mb-2 size-10" />
            {data.arabic ? (
              <p dir="rtl" lang="ar" className="text-base leading-loose">
                {data.arabic}
              </p>
            ) : null}
            <p className="text-sm leading-relaxed italic">{data.text}</p>
            {data.source ? (
              <p className="mt-3 text-[0.6rem] tracking-[0.28em] text-[var(--c-muted)] uppercase">
                {data.source}
              </p>
            ) : null}
          </div>
        </div>
      </Reveal>
    </Section>
  );
}

function Couple({ data, layout }: SectionProps<'couple'>) {
  const { t } = useLanguage();
  const stacked = (layout ?? 'couple-stacked') === 'couple-stacked';

  const person = (role: string, people: (typeof data)['bride'], delay: number) => (
    <Reveal delay={delay} className="text-center">
      <div className="relative mx-auto w-40 overflow-hidden rounded-t-[999px] rounded-b-[var(--radius)] border border-[var(--c-accent)]/50">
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
        <div className={stacked ? 'flex items-center justify-center gap-3' : 'hidden'}>
          <span aria-hidden="true" className="h-px w-10 bg-[var(--c-accent)]/60" />
          <span aria-hidden="true" className="size-2 rotate-45 border border-[var(--c-accent)]" />
          <span aria-hidden="true" className="h-px w-10 bg-[var(--c-accent)]/60" />
        </div>
        {person(t('couple.groomLabel'), data.groom, 0.1)}
      </div>
    </Section>
  );
}

function Gallery({ data, layout, tokens }: SectionProps<'gallery'>) {
  const { t } = useLanguage();
  const preset = layout ?? 'gallery-masonry';
  if (data.length === 0) return null;

  return (
    <Section id="gallery" layout={preset}>
      <SectionTitle eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} />
      <div
        className={
          preset === 'gallery-grid' ? 'grid grid-cols-2 gap-3' : 'columns-2 gap-3 [&>*]:mb-3'
        }
      >
        {data.map((item, index) => (
          <Reveal key={`${item.url}-${index}`} delay={index * 0.05}>
            <div className="relative overflow-hidden rounded-[var(--radius)] border border-[var(--c-accent)]/40">
              <Photo
                src={item.url}
                alt={item.alt}
                aspect="aspect-[4/5]"
                rounded="rounded-none"
                art="gallery"
              />
              <BatikKawung
                tokens={tokens}
                opacity={0.08}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-10 w-full"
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
  quote: Quote,
  couple: Couple,
  gallery: Gallery,
};

/** Ornamen latar: batik bergeser sangat lambat + kabut pendopo. */
export function Decor({ tokens }: { tokens: ThemeTokens }) {
  return (
    <div className="absolute inset-0">
      <BatikParang
        tokens={tokens}
        opacity={0.07}
        className="absolute inset-0 size-full motion-safe:animate-[batik-drift_60s_linear_infinite]"
      />
      <BatikKawung tokens={tokens} opacity={0.05} className="absolute inset-0 size-full" />
      <Carving
        tokens={tokens}
        opacity={0.12}
        className="absolute -top-6 -left-8 size-40 motion-safe:animate-[ornament-sway_11s_ease-in-out_infinite_alternate]"
      />
      <Gunungan tokens={tokens} opacity={0.06} className="absolute top-[64%] -right-6 h-56 w-40" />
      <Particles preset="sparkles" count={12} className="opacity-20" />
    </div>
  );
}
