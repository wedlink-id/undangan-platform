'use client';

import type { SectionProps, ThemeSections, ThemeTokens } from '@/themes/_core/contract';
import { OpeningGate } from '@/themes/_core/openings/OpeningGate';
import { Ornament } from '@/themes/_core/motion/Ornament';
import { Particles } from '@/themes/_core/motion/Particles';
import { FloralSpray, LeafVine } from '@/themes/_shared/ornaments';
import { useParallax } from '@/themes/_core/motion/useParallax';
import { formatEventDate } from '@/lib/date';
import { OrnamentDivider, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';

/**
 * Rose Garden — taman romantis.
 * Ciri: lengkung arch, script nama, ornamen botani, kelopak jatuh, kartu membulat.
 */

function ArchFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-t-[999px] rounded-b-[var(--radius)] border border-[var(--c-accent)]/50 bg-[var(--c-surface)]">
      {children}
    </div>
  );
}

export function Cover({ data, invitation, guest, coverActions }: SectionProps<'cover'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];

  return (
    <section
      data-testid="cover"
      id="cover"
      className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden bg-[radial-gradient(120%_80%_at_50%_0%,#fff_0%,var(--c-bg)_55%,color-mix(in_oklab,var(--c-accent)_38%,var(--c-bg))_100%)] px-6 py-10 text-center"
    >
      <Particles preset="petals" count={22} className="opacity-70" />
      <Ornament
        preset="botanical"
        className="absolute -top-6 -left-8 h-40 w-40 opacity-40"
        color="var(--c-primary)"
        sway
      />
      <Ornament
        preset="botanical"
        className="absolute -right-8 bottom-8 h-40 w-40 opacity-40"
        color="var(--c-primary)"
        sway
        flip
      />

      <p className="relative mt-6 text-[0.65rem] tracking-[0.4em] text-[var(--c-muted)] uppercase">
        {data.label || t('cover.invitationOf')}
      </p>

      <div className="relative flex flex-col items-center gap-5">
        <ArchFrame>
          <div className="flex h-44 w-64 flex-col items-center justify-center gap-1 bg-[linear-gradient(180deg,color-mix(in_oklab,var(--c-accent)_28%,white),var(--c-surface))]">
            <span className="text-[0.55rem] tracking-[0.34em] text-[var(--c-muted)] uppercase">
              undangan pernikahan
            </span>
            <span className="font-script text-3xl text-[var(--c-primary)]">
              {couple?.bride.name || 'Mempelai'}
            </span>
            <span className="font-display text-xs tracking-[0.3em] text-[var(--c-muted)] uppercase">
              &amp;
            </span>
            <span className="font-script text-3xl text-[var(--c-primary)]">
              {couple?.groom.name || 'Mempelai'}
            </span>
          </div>
        </ArchFrame>

        {mainEvent ? (
          <p className="text-[0.7rem] tracking-[0.22em] text-[var(--c-muted)] uppercase">
            {formatEventDate(mainEvent)}
          </p>
        ) : null}
      </div>

      <div className="relative w-full max-w-[19rem] space-y-3 rounded-[calc(var(--radius)+8px)] border border-[var(--c-accent)]/60 bg-white/80 px-5 py-4 backdrop-blur">
        {coverActions?.showGuestName !== false ? (
          <div data-testid="cover-guest-name">
            <p className="text-[0.6rem] tracking-[0.28em] text-[var(--c-muted)] uppercase">
              Kepada Yth.
            </p>
            <p className="text-sm font-semibold">
              {coverActions?.guestName || guest?.name || 'Tamu Undangan'}
            </p>
          </div>
        ) : null}
        <button
          type="button"
          data-testid="open-invitation"
          onClick={coverActions?.onOpen}
          className="min-h-11 w-full rounded-full bg-[var(--c-primary)] px-6 text-sm font-semibold text-white shadow-[0_12px_28px_-12px_var(--c-primary)] motion-safe:animate-[pulse-soft_3.4s_ease-in-out_infinite]"
        >
          {t('cover.open')}
        </button>
        <p className="text-[0.6rem] text-[var(--c-muted)]">{t('cover.hint')}</p>
      </div>

      <OpeningGate type="door" isPlaying={Boolean(coverActions?.isOpening)} durationMs={1600} />
    </section>
  );
}

function Hero({ data, invitation }: SectionProps<'hero'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];
  const { ref } = useParallax(0.08, 'high');

  return (
    <section id="hero" data-testid="section-hero" className="relative overflow-hidden px-6 pt-12">
      <div
        ref={ref}
        className="relative mx-auto w-full max-w-[22rem] overflow-hidden rounded-t-[999px] rounded-b-[var(--radius)] border border-[var(--c-accent)]/60"
      >
        <div className="grid aspect-[3/4.1] place-items-center bg-[linear-gradient(170deg,color-mix(in_oklab,var(--c-accent)_45%,white),color-mix(in_oklab,var(--c-primary)_22%,white))]">
          {data.photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- aset foto tamu
            <img
              src={data.photo}
              alt="Foto pasangan"
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="font-script text-5xl text-white/85">
              {(couple?.bride.name || 'L').slice(0, 1)}
              {(couple?.groom.name || 'B').slice(0, 1)}
            </span>
          )}
        </div>
      </div>
      <div className="relative mx-auto -mt-10 max-w-[20rem] rounded-[var(--radius)] bg-[var(--c-surface)]/95 px-5 py-4 text-center shadow-[0_22px_50px_-30px_rgba(0,0,0,0.5)] backdrop-blur">
        <p className="font-script text-4xl leading-none text-[var(--c-primary)]">
          {couple?.bride.name} &amp; {couple?.groom.name}
        </p>
        <p className="mt-2 text-[0.62rem] tracking-[0.28em] text-[var(--c-muted)] uppercase">
          {data.tagline || t('hero.taglineFallback')}
        </p>
        {mainEvent ? (
          <p className="mt-1 text-xs text-[var(--c-muted)]">
            {formatEventDate(mainEvent)} · {mainEvent.venue}
          </p>
        ) : null}
      </div>
    </section>
  );
}

function Quote({ data }: SectionProps<'quote'>) {
  return (
    <Section id="quote" className="text-center">
      <Reveal>
        <Ornament
          preset="botanical"
          className="mx-auto mb-2 h-16 w-16 opacity-40"
          color="var(--c-primary)"
        />
        <blockquote className="font-display text-lg leading-relaxed text-balance text-[var(--c-text)] italic">
          “{data.text}”
        </blockquote>
        {data.source ? (
          <p className="mt-3 text-[0.6rem] tracking-[0.26em] text-[var(--c-muted)] uppercase">
            {data.source}
          </p>
        ) : null}
        <OrnamentDivider className="mt-4 text-[var(--c-accent)]" />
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
    <Section id="couple">
      <SectionTitle eyebrow={t('couple.eyebrow')} title={t('couple.title')} />
      <div className="space-y-6">
        {people.map(({ person, label }, index) => (
          <Reveal key={label} delay={index * 0.08}>
            <article className="relative overflow-hidden rounded-[calc(var(--radius)+6px)] border border-[var(--c-accent)]/50 bg-[var(--c-surface)] p-4">
              <Ornament
                preset="leaf"
                className="absolute -top-3 -right-4 h-20 w-16 opacity-30"
                color="var(--c-primary)"
                sway
              />
              <div className="flex items-center gap-4">
                <div className="size-24 shrink-0 overflow-hidden rounded-t-full rounded-b-[var(--radius)] bg-[linear-gradient(160deg,var(--c-accent),color-mix(in_oklab,var(--c-primary)_40%,white))]">
                  {person.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- aset foto mempelai
                    <img
                      src={person.photo}
                      alt={person.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-script grid h-full place-items-center text-3xl text-white/85">
                      {person.name.slice(0, 1)}
                    </span>
                  )}
                </div>
                <div className="space-y-0.5">
                  <p className="text-[0.55rem] tracking-[0.28em] text-[var(--c-muted)] uppercase">
                    {label}
                  </p>
                  <p className="font-script text-3xl leading-none text-[var(--c-primary)]">
                    {person.name}
                  </p>
                  <p className="text-xs font-semibold">{person.full}</p>
                  <p className="text-[0.7rem] leading-relaxed text-[var(--c-muted)]">
                    {[person.birthOrder, person.father, person.mother].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </div>
            </article>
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
    <Section id="gallery">
      <SectionTitle eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} />
      <div className="grid grid-cols-2 gap-3">
        {data.map((item, index) => (
          <Reveal key={`${item.url}-${index}`} delay={index * 0.05}>
            <figure
              className={`overflow-hidden rounded-[calc(var(--radius)-4px)] border border-[var(--c-accent)]/60 bg-white p-1.5 shadow-sm ${
                index % 2 === 0 ? 'rotate-[-1.2deg]' : 'rotate-[1.4deg]'
              }`}
            >
              <div className="aspect-square overflow-hidden rounded-[calc(var(--radius)-10px)] bg-[linear-gradient(150deg,color-mix(in_oklab,var(--c-accent)_45%,white),color-mix(in_oklab,var(--c-primary)_18%,white))]">
                {item.url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- aset foto tamu
                  <img
                    src={item.url}
                    alt={item.alt || `Foto ${index + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-script grid h-full place-items-center text-2xl text-white/80">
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
    <Section id="closing" className="pb-24 text-center">
      <Ornament
        preset="botanical"
        className="mx-auto mb-2 h-20 w-20 opacity-40"
        color="var(--c-primary)"
        sway
      />
      <Reveal>
        <p className="text-sm leading-relaxed text-[var(--c-muted)]">{data.text}</p>
        {mainEvent ? (
          <p className="mt-3 text-[0.62rem] tracking-[0.24em] text-[var(--c-muted)] uppercase">
            {formatEventDate(mainEvent)}
          </p>
        ) : null}
        <p className="font-script mt-5 text-4xl text-[var(--c-primary)]">{data.signature}</p>
        <p className="mt-1 text-[0.62rem] tracking-[0.2em] text-[var(--c-muted)] uppercase">
          {data.family}
        </p>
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

/** Ornamen latar global tema (kelopak jatuh + sulur botani prosedural). */
export function Decor({ tokens }: { tokens: ThemeTokens }) {
  return (
    <div className="absolute inset-0">
      <FloralSpray tokens={tokens} opacity={0.18} className="absolute top-24 -left-8 size-40" />
      <FloralSpray
        tokens={tokens}
        opacity={0.12}
        className="absolute top-[58%] -right-10 size-48 -scale-x-100"
      />
      <LeafVine
        tokens={tokens}
        opacity={0.22}
        className="absolute inset-x-0 top-[36%] h-16 w-full"
      />
      <Particles preset="petals" count={18} className="opacity-40" />
    </div>
  );
}

/** Kartu acara bergaya taman (dipakai sebagai override event). */
export function Events({ data }: SectionProps<'events'>) {
  const { t } = useLanguage();
  if (data.length === 0) return null;
  return (
    <Section id="events">
      <SectionTitle eyebrow={t('events.eyebrow')} title={t('events.title')} />
      <div className="space-y-4">
        {data.map((event, index) => (
          <Reveal key={`${event.key}-${index}`}>
            <article className="rounded-[calc(var(--radius)+4px)] border border-[var(--c-accent)]/60 bg-[var(--c-surface)] p-5 text-center">
              <p className="font-script text-2xl text-[var(--c-primary)]">{event.title}</p>
              <p className="mt-1 text-sm font-medium">{formatEventDate(event)}</p>
              <p className="text-xs text-[var(--c-muted)]">
                {event.start}
                {event.end ? `–${event.end}` : ''} {event.tz}
              </p>
              <p className="mt-2 text-sm">{event.venue}</p>
              <p className="text-xs text-[var(--c-muted)]">{event.address}</p>
              {event.mapUrl ? (
                <a
                  href={event.mapUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-3 inline-flex min-h-9 items-center rounded-full bg-[var(--c-primary)] px-4 text-xs font-semibold text-white"
                >
                  Petunjuk Arah
                </a>
              ) : null}
            </article>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
