'use client';

import type { SectionProps, ThemeSections, ThemeTokens } from '@/themes/_core/contract';
import type { SectionDataMap } from '@/types/section-data';
import { OpeningGate } from '@/themes/_core/openings/OpeningGate';
import { Particles } from '@/themes/_core/motion/Particles';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { formatEventDate } from '@/lib/date';
import { Postmark, WaxSeal, PaperTexture } from '@/themes/_shared/ornaments';
import { Photo, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';

/**
 * Vintage Letter — "Surat Lama" (docs/19 §3).
 * Ciri: kertas tua bertepi sobek, segel lilin, cap pos, garis emas ganda,
 * foto sepia bersudut foto, sapaan tulisan tangan Pinyon Script.
 */

/** Garis emas ganda khas surat resmi. */
function DoubleRule({ className = '' }: { className?: string }) {
  return (
    <div className={`space-y-1 ${className}`} aria-hidden="true">
      <span className="block h-px w-full bg-[var(--c-accent)]/70" />
      <span className="block h-px w-full bg-[var(--c-accent)]/35" />
    </div>
  );
}

/** Kartu surat: kertas, tepi berbingkai tipis, sudut terlipat. */
function LetterCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative border border-[var(--c-accent)]/40 bg-[var(--c-surface)] px-5 py-6 shadow-[0_22px_50px_-34px_rgba(60,40,25,0.6)] ${className}`}
    >
      <span className="pointer-events-none absolute inset-2 border border-dashed border-[var(--c-accent)]/25" />
      {children}
    </div>
  );
}

/** Sudut foto segitiga (photo corner) ala album lama. */
function PhotoCorners() {
  const corner = 'pointer-events-none absolute size-5 border-[var(--c-accent)]';
  return (
    <span aria-hidden="true">
      <span className={`${corner} top-0 left-0 border-t-2 border-l-2`} />
      <span className={`${corner} top-0 right-0 border-t-2 border-r-2`} />
      <span className={`${corner} bottom-0 left-0 border-b-2 border-l-2`} />
      <span className={`${corner} right-0 bottom-0 border-r-2 border-b-2`} />
    </span>
  );
}

export function Cover({ data, invitation, guest, coverActions, tokens }: SectionProps<'cover'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];
  const stage = coverActions?.isOpening ? 3 : coverActions?.isOpened ? 4 : 0;

  return (
    <section
      id="cover"
      data-testid="cover"
      data-opening-stage={stage}
      className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden bg-[var(--c-bg)] px-6 py-9 text-center"
    >
      <PaperTexture className="absolute inset-0 size-full" opacity={0.12} />

      <header className="relative w-full">
        <DoubleRule />
        <p className="mt-3 text-[0.58rem] tracking-[0.42em] text-[var(--c-muted)] uppercase">
          {data.label || t('cover.invitationOf')}
        </p>
        <DoubleRule className="mt-3" />
      </header>

      <div className="relative flex flex-col items-center gap-3">
        <Postmark tokens={tokens} className="size-16 opacity-40" />
        <p className="font-script text-2xl text-[var(--c-primary)]">
          {couple?.bride.name || 'Mempelai'}
        </p>
        <p className="font-display text-lg tracking-[0.3em] text-[var(--c-muted)] uppercase">dan</p>
        <p className="font-script text-2xl text-[var(--c-primary)]">
          {couple?.groom.name || 'Mempelai'}
        </p>
        {mainEvent ? (
          <p className="text-[0.62rem] tracking-[0.26em] text-[var(--c-muted)] uppercase">
            {formatEventDate(mainEvent)}
          </p>
        ) : null}
      </div>

      <div className="relative w-full max-w-[19rem]">
        <LetterCard>
          {coverActions?.showGuestName !== false ? (
            <div data-testid="cover-guest-name">
              <p className="text-[0.56rem] tracking-[0.34em] text-[var(--c-muted)] uppercase">
                {t('cover.dear')}
              </p>
              <p className="font-display mt-1 text-lg leading-tight">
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
            className="mt-4 min-h-11 w-full border border-[var(--c-primary)] bg-[var(--c-primary)] px-5 text-[0.66rem] font-semibold tracking-[0.3em] text-[var(--c-surface)] uppercase"
          >
            {t('cover.open')}
          </button>
        </LetterCard>
        <WaxSeal tokens={tokens} className="absolute -top-7 left-1/2 size-14 -translate-x-1/2" />
      </div>

      <OpeningGate type="envelope" isPlaying={Boolean(coverActions?.isOpening)} durationMs={2400} />
    </section>
  );
}

function Hero({ data, invitation, tokens, layout }: SectionProps<'hero'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];
  const preset = layout ?? 'hero-framed';

  const names = (
    <>
      <p className="font-script text-4xl leading-none text-[var(--c-primary)]">
        {couple?.bride.name || t('couple.brideLabel')}{' '}
        <span className="text-[var(--c-accent)]">&amp;</span>{' '}
        {couple?.groom.name || t('couple.groomLabel')}
      </p>
      {data.tagline ? (
        <p className="mt-2 text-[0.66rem] tracking-[0.28em] uppercase opacity-70">{data.tagline}</p>
      ) : null}
      {mainEvent ? (
        <p className="mt-1 text-xs opacity-75">
          {formatEventDate(mainEvent)} · {mainEvent.venue}
        </p>
      ) : null}
    </>
  );

  const photo = (
    <div className="relative">
      <PhotoCorners />
      <Photo
        src={data.photo}
        alt={t('hero.photoAlt')}
        art="scene"
        aspect={preset === 'hero-split' ? 'aspect-[4/5]' : 'aspect-[3/4]'}
        rounded="rounded-none"
        monogram={(couple?.bride.name || 'L').slice(0, 1)}
      />
    </div>
  );

  if (preset === 'hero-split') {
    return (
      <Section id="hero" layout="hero-split" className="px-6">
        <Reveal>
          <DoubleRule />
          <div className="mt-4 text-center">{names}</div>
        </Reveal>
        <div className="mt-6">{photo}</div>
      </Section>
    );
  }

  return (
    <Section id="hero" layout="hero-framed" className="px-6">
      <Reveal>
        <div className="mx-auto w-full max-w-[21rem]">
          {photo}
          <LetterCard className="mt-4 text-center">
            {names}
            <WaxSeal tokens={tokens} className="absolute -right-5 -bottom-5 size-12 opacity-90" />
          </LetterCard>
        </div>
      </Reveal>
    </Section>
  );
}

function Quote({ data }: SectionProps<'quote'>) {
  if (!data.text && !data.arabic) return null;
  return (
    <Section id="quote" className="px-6">
      <Reveal>
        <LetterCard className="text-center">
          <p className="font-script text-lg text-[var(--c-accent)]">&#10077;</p>
          {data.arabic ? (
            <p dir="rtl" className="text-lg leading-loose">
              {data.arabic}
            </p>
          ) : null}
          <p className="mt-2 text-sm leading-relaxed italic">{data.text}</p>
          {data.source ? (
            <p className="mt-3 text-[0.6rem] tracking-[0.3em] uppercase opacity-70">
              {data.source}
            </p>
          ) : null}
        </LetterCard>
      </Reveal>
    </Section>
  );
}

type Person = SectionDataMap['couple']['bride'];

function PersonSheet({ person, role }: { person: Person; role: string }) {
  return (
    <article className="relative text-center">
      <div className="relative mx-auto w-40">
        <PhotoCorners />
        <Photo
          src={person.photo}
          alt={person.full || person.name}
          aspect="aspect-[3/4]"
          rounded="rounded-none"
        />
      </div>
      <p className="mt-3 text-[0.58rem] tracking-[0.3em] text-[var(--c-muted)] uppercase">{role}</p>
      <p className="font-script text-2xl text-[var(--c-primary)]">{person.name}</p>
      <p className="text-xs font-medium">{person.full}</p>
      {person.birthOrder ? <p className="text-[0.7rem] opacity-70">{person.birthOrder}</p> : null}
      <p className="mt-2 text-[0.7rem] leading-relaxed opacity-75">
        {person.father ? `Putra/Putri dari ${person.father}` : ''}
        {person.mother ? ` & ${person.mother}` : ''}
      </p>
      {person.instagram ? (
        <a
          href={`https://instagram.com/${person.instagram}`}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-2 inline-flex min-h-9 items-center text-[0.7rem] text-[var(--c-accent)] underline underline-offset-4"
        >
          @{person.instagram}
        </a>
      ) : null}
    </article>
  );
}

function Couple({ data, layout }: SectionProps<'couple'>) {
  const { t } = useLanguage();
  const stacked = (layout ?? 'couple-stacked') === 'couple-stacked';
  return (
    <Section id="couple" layout={stacked ? 'couple-stacked' : 'couple-side'}>
      <SectionTitle eyebrow={t('couple.eyebrow')} title={t('couple.title')} />
      <div className={stacked ? 'space-y-10' : 'grid grid-cols-2 gap-4'}>
        <Reveal>
          <PersonSheet person={data.bride} role={t('couple.brideLabel')} />
        </Reveal>
        <Reveal delay={0.1}>
          <div className={stacked ? 'mb-8 flex items-center justify-center gap-3' : 'hidden'}>
            <DoubleRule className="w-16" />
            <p className="font-script text-xl text-[var(--c-accent)]">&amp;</p>
            <DoubleRule className="w-16" />
          </div>
          <PersonSheet person={data.groom} role={t('couple.groomLabel')} />
        </Reveal>
      </div>
    </Section>
  );
}

function Gallery({ data, layout }: SectionProps<'gallery'>) {
  const { t } = useLanguage();
  const items = data;
  const preset = layout ?? 'gallery-carousel';
  if (items.length === 0) return null;

  return (
    <Section id="gallery" layout={preset}>
      <SectionTitle eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} />
      {preset === 'gallery-masonry' ? (
        <div className="columns-2 gap-3 [&>*]:mb-3">
          {items.map((item, index) => (
            <Reveal key={`${item.url}-${index}`} delay={index * 0.04}>
              <div className="relative">
                <PhotoCorners />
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
      ) : (
        <ul className="flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto pb-2">
          {items.map((item, index) => (
            <li key={`${item.url}-${index}`} className="w-48 shrink-0 snap-center">
              <div className="relative">
                <PhotoCorners />
                <Photo
                  src={item.url}
                  alt={item.alt}
                  aspect="aspect-[4/5]"
                  rounded="rounded-none"
                  art="gallery"
                />
                <p className="mt-2 text-center text-[0.6rem] tracking-[0.24em] uppercase opacity-60">
                  No. {String(index + 1).padStart(2, '0')}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function Closing({ data }: SectionProps<'closing'>) {
  const { t } = useLanguage();
  return (
    <Section id="closing" className="px-6 pb-20 text-center">
      <Reveal>
        <LetterCard>
          <DoubleRule />
          <p className="mt-4 text-sm leading-relaxed">{data.text || t('closing.thanks')}</p>
          <p className="mt-4 text-[0.62rem] tracking-[0.28em] text-[var(--c-muted)] uppercase">
            {data.family}
          </p>
          <p className="font-script mt-2 text-2xl text-[var(--c-primary)]">{data.signature}</p>
          <DoubleRule className="mt-4" />
        </LetterCard>
      </Reveal>
    </Section>
  );
}

export const sections: ThemeSections = {
  cover: Cover,
  hero: Hero,
  quote: Quote,
  couple: Couple,
  gallery: Gallery,
  closing: Closing,
};

/** Ornamen latar global: tekstur kertas + debu emas melayang. */
export function Decor({ tokens }: { tokens: ThemeTokens }) {
  return (
    <div className="absolute inset-0">
      <PaperTexture className="absolute inset-0 size-full" opacity={0.06} />
      <Postmark tokens={tokens} className="absolute -top-2 -left-6 size-28 opacity-15" />
      <Postmark tokens={tokens} className="absolute top-[54%] -right-8 size-32 opacity-10" />
      <Particles preset="sparkles" count={18} className="opacity-30" />
    </div>
  );
}
