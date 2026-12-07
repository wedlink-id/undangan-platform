'use client';

import type { SectionProps, ThemeSections, ThemeTokens } from '@/themes/_core/contract';
import { OpeningGate } from '@/themes/_core/openings/OpeningGate';
import { Ornament } from '@/themes/_core/motion/Ornament';
import { Particles } from '@/themes/_core/motion/Particles';
import { Carving, GrainOverlay, PaperTexture } from '@/themes/_shared/ornaments';
import { formatEventDate } from '@/lib/date';
import { Reveal, Section, SectionTitle } from '@/themes/_shared/ui';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';

/**
 * Burgundy Vintage — surat tua.
 * Ciri: kertas krem, huruf kapital berspasi, garis emas ganda, segel lilin,
 * foto sepia berbingkai, tanda tangan script Pinyon.
 */

function GoldRule({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-2 ${className}`} aria-hidden="true">
      <span className="h-px w-12 bg-[var(--c-accent)]/70" />
      <span className="size-1 rotate-45 bg-[var(--c-accent)]" />
      <span className="h-px w-12 bg-[var(--c-accent)]/70" />
    </div>
  );
}

function PaperCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative border border-[var(--c-accent)]/45 bg-[var(--c-surface)] p-5 shadow-[0_18px_40px_-30px_rgba(91,27,37,0.55)] ${className}`}
    >
      <span className="pointer-events-none absolute inset-1 border border-[var(--c-accent)]/25" />
      {children}
    </div>
  );
}

function Cover({ data, invitation, guest, coverActions }: SectionProps<'cover'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];

  return (
    <section
      data-testid="cover"
      id="cover"
      className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden bg-[linear-gradient(180deg,var(--c-bg),color-mix(in_oklab,var(--c-accent)_16%,var(--c-bg)))] px-6 py-10 text-center"
    >
      <Particles preset="sparkles" count={16} className="opacity-40" />
      <Ornament
        preset="flourish"
        className="absolute inset-x-0 top-0 mx-auto h-32 w-32 opacity-40"
        color="var(--c-accent)"
      />

      <p className="relative mt-8 text-[0.58rem] tracking-[0.5em] text-[var(--c-muted)] uppercase">
        {data.label || t('cover.invitationOf')}
      </p>

      <div className="relative space-y-4">
        <p className="font-display text-[2.1rem] leading-none tracking-[0.08em] text-[var(--c-primary)] uppercase">
          {couple?.bride.name || 'Mempelai'}
        </p>
        <p className="font-script text-2xl text-[var(--c-accent)]">&amp;</p>
        <p className="font-display text-[2.1rem] leading-none tracking-[0.08em] text-[var(--c-primary)] uppercase">
          {couple?.groom.name || 'Mempelai'}
        </p>
        <GoldRule />
        {mainEvent ? (
          <p className="text-[0.62rem] tracking-[0.3em] text-[var(--c-muted)] uppercase">
            {formatEventDate(mainEvent)}
          </p>
        ) : null}
      </div>

      <PaperCard className="relative w-full max-w-[19rem]">
        <p className="text-[0.58rem] tracking-[0.34em] text-[var(--c-muted)] uppercase">
          Kepada Yth.
        </p>
        <p className="font-display mt-1 text-lg">
          {coverActions?.guestName || guest?.name || 'Tamu Undangan'}
        </p>
        <p className="text-[0.62rem] text-[var(--c-muted)]">{t('cover.atPlace')}</p>
        <button
          type="button"
          data-testid="open-invitation"
          onClick={coverActions?.onOpen}
          className="mt-4 min-h-11 w-full border border-[var(--c-primary)] bg-[var(--c-primary)] px-5 text-[0.68rem] font-semibold tracking-[0.3em] text-[var(--c-surface)] uppercase"
        >
          {t('cover.open')}
        </button>
      </PaperCard>

      <OpeningGate type="envelope" isPlaying={Boolean(coverActions?.isOpening)} durationMs={2400} />
    </section>
  );
}

function Hero({ data, invitation }: SectionProps<'hero'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];

  return (
    <section id="hero" data-testid="section-hero" className="px-6 py-12 text-center">
      <Reveal>
        <div className="mx-auto w-full max-w-[20rem] border border-[var(--c-accent)]/50 bg-[var(--c-surface)] p-2">
          <div className="aspect-[4/5] overflow-hidden bg-[#e8ddcd]">
            {data.photo ? (
              // eslint-disable-next-line @next/next/no-img-element -- aset foto tamu
              <img
                src={data.photo}
                alt="Foto pasangan"
                loading="lazy"
                className="h-full w-full object-cover sepia-[0.35]"
              />
            ) : (
              <div className="grid h-full place-items-center bg-[linear-gradient(160deg,#e6d8c3,#cbb79a)]">
                <span className="font-display text-4xl tracking-[0.2em] text-[var(--c-primary)]/60">
                  {(couple?.bride.name || 'L').slice(0, 1)}
                  {(couple?.groom.name || 'B').slice(0, 1)}
                </span>
              </div>
            )}
          </div>
        </div>
        <p className="font-script mt-5 text-4xl text-[var(--c-primary)]">
          {couple?.bride.name} &amp; {couple?.groom.name}
        </p>
        <GoldRule className="mt-2" />
        <p className="mt-3 text-[0.62rem] tracking-[0.28em] text-[var(--c-muted)] uppercase">
          {data.tagline || t('hero.taglineFallback')}
        </p>
        {mainEvent ? (
          <p className="mt-1 text-xs text-[var(--c-muted)]">
            {formatEventDate(mainEvent)} · {mainEvent.venue}
          </p>
        ) : null}
      </Reveal>
    </section>
  );
}

function Quote({ data }: SectionProps<'quote'>) {
  return (
    <Section id="quote" className="px-6">
      <Reveal>
        <PaperCard className="text-center">
          <Ornament
            preset="flourish"
            className="mx-auto h-10 w-10 opacity-50"
            color="var(--c-accent)"
          />
          <blockquote className="font-display mt-2 text-lg leading-relaxed text-balance italic">
            “{data.text}”
          </blockquote>
          {data.source ? (
            <p className="mt-3 text-[0.58rem] tracking-[0.28em] text-[var(--c-muted)] uppercase">
              {data.source}
            </p>
          ) : null}
        </PaperCard>
      </Reveal>
    </Section>
  );
}

function Couple({ data, invitation }: SectionProps<'couple'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple ?? data;
  const people = [
    { person: couple.bride, label: t('couple.brideLabel') },
    { person: couple.groom, label: t('couple.groomLabel') },
  ];

  return (
    <Section id="couple" className="px-6">
      <SectionTitle eyebrow={t('couple.eyebrow')} title={t('couple.title')} />
      <div className="space-y-5">
        {people.map(({ person, label }, index) => (
          <Reveal key={label} delay={index * 0.08}>
            <PaperCard>
              <div className="flex items-center gap-4">
                <div className="size-20 shrink-0 border border-[var(--c-accent)]/50 bg-[#e8ddcd]">
                  {person.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- aset foto mempelai
                    <img
                      src={person.photo}
                      alt={person.name}
                      loading="lazy"
                      className="h-full w-full object-cover sepia-[0.3]"
                    />
                  ) : (
                    <span className="font-display grid h-full place-items-center text-2xl text-[var(--c-primary)]/60">
                      {person.name.slice(0, 1)}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[0.55rem] tracking-[0.3em] text-[var(--c-muted)] uppercase">
                    {label}
                  </p>
                  <p className="font-script truncate text-3xl leading-none text-[var(--c-primary)]">
                    {person.name}
                  </p>
                  <p className="font-display text-sm">{person.full}</p>
                  <p className="text-[0.68rem] leading-relaxed text-[var(--c-muted)]">
                    {[person.birthOrder, person.father, person.mother].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </div>
            </PaperCard>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

function Events({ data }: SectionProps<'events'>) {
  const { t } = useLanguage();
  if (data.length === 0) return null;

  return (
    <Section id="events" className="px-6">
      <SectionTitle eyebrow={t('events.eyebrow')} title={t('events.title')} />
      <div className="space-y-5">
        {data.map((event, index) => (
          <Reveal key={`${event.key}-${index}`}>
            <PaperCard className="text-center">
              <p className="font-display text-xl tracking-[0.12em] text-[var(--c-primary)] uppercase">
                {event.title}
              </p>
              <GoldRule className="my-2" />
              <p className="text-sm font-medium">{formatEventDate(event)}</p>
              <p className="text-xs text-[var(--c-muted)]">
                {event.start}
                {event.end ? `–${event.end}` : ''} {event.tz}
              </p>
              <p className="mt-3 text-sm">{event.venue}</p>
              <p className="text-xs leading-relaxed text-[var(--c-muted)]">{event.address}</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {event.mapUrl ? (
                  <a
                    href={event.mapUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex min-h-9 items-center border border-[var(--c-primary)] px-3 text-[0.65rem] font-semibold tracking-[0.16em] text-[var(--c-primary)] uppercase"
                  >
                    Petunjuk Arah
                  </a>
                ) : null}
              </div>
            </PaperCard>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

function Gallery({ data }: SectionProps<'gallery'>) {
  const { t } = useLanguage();
  if (data.length === 0) return null;

  return (
    <Section id="gallery" className="px-6">
      <SectionTitle eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} />
      <div className="grid grid-cols-2 gap-3">
        {data.map((item, index) => (
          <Reveal key={`${item.url}-${index}`} delay={index * 0.05}>
            <figure className="border border-[var(--c-accent)]/50 bg-[var(--c-surface)] p-1.5">
              <div className="aspect-[4/5] overflow-hidden bg-[#e8ddcd]">
                {item.url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- aset foto tamu
                  <img
                    src={item.url}
                    alt={item.alt || `Foto ${index + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover sepia-[0.25]"
                  />
                ) : (
                  <span className="font-display grid h-full place-items-center text-xl text-[var(--c-primary)]/50">
                    {index + 1}
                  </span>
                )}
              </div>
            </figure>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

function Closing({ data, invitation }: SectionProps<'closing'>) {
  const mainEvent = invitation?.content.events[0];

  return (
    <Section id="closing" className="px-6 pb-24 text-center">
      <Ornament
        preset="flourish"
        className="mx-auto h-16 w-16 opacity-40"
        color="var(--c-accent)"
      />
      <Reveal>
        <p className="text-sm leading-relaxed text-[var(--c-muted)]">{data.text}</p>
        {mainEvent ? (
          <p className="mt-3 text-[0.6rem] tracking-[0.26em] text-[var(--c-muted)] uppercase">
            {formatEventDate(mainEvent)}
          </p>
        ) : null}
        <p className="font-script mt-6 text-4xl text-[var(--c-primary)]">{data.signature}</p>
        <p className="mt-1 text-[0.6rem] tracking-[0.22em] text-[var(--c-muted)] uppercase">
          {data.family}
        </p>
        <div className="mx-auto mt-6 flex size-12 items-center justify-center rounded-full bg-[var(--c-primary)] text-[0.5rem] font-semibold tracking-[0.16em] text-[var(--c-accent)]">
          L &amp; B
        </div>
      </Reveal>
    </Section>
  );
}

export const sections: ThemeSections = {
  cover: Cover,
  hero: Hero,
  quote: Quote,
  couple: Couple,
  events: Events,
  gallery: Gallery,
  closing: Closing,
};

/** Ornamen latar halus (tekstur kertas, ukiran emas sudut, debu emas). */
export function Decor({ tokens }: { tokens: ThemeTokens }) {
  return (
    <div className="absolute inset-0">
      <PaperTexture className="absolute inset-0 size-full" opacity={0.07} />
      <GrainOverlay className="absolute inset-0 size-full" opacity={0.04} />
      <Carving tokens={tokens} opacity={0.14} className="absolute -top-4 -left-6 size-40" />
      <Carving
        tokens={tokens}
        opacity={0.1}
        className="absolute top-[62%] -right-8 size-44 -scale-x-100"
      />
      <Particles preset="sparkles" count={14} className="opacity-30" />
    </div>
  );
}
