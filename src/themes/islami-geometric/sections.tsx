'use client';

import type { SectionProps, ThemeSections, ThemeTokens } from '@/themes/_core/contract';
import { OpeningGate } from '@/themes/_core/openings/OpeningGate';
import { Particles } from '@/themes/_core/motion/Particles';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { formatEventDate } from '@/lib/date';
import { Arabesque, CrescentStar, MihrabArch } from '@/themes/_shared/ornaments';
import { Photo, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';

/**
 * Islami Geometric — "Arabesque" (docs/19 §4).
 * Ciri: lengkung mihrab/ogee, pola bintang delapan segi yang berputar sangat
 * lambat (≥40 dtk), salam pembuka, ayat Arab RTL besar, border tessellation.
 * Tanpa ilustrasi makhluk; hanya geometri dan kaligrafi.
 */

/** Border tessellation tipis untuk kartu section. */
function Tessellation({ tokens, className = '' }: { tokens: ThemeTokens; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[var(--radius)] ${className}`}
    >
      <Arabesque tokens={tokens} opacity={0.12} className="size-full" />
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
      className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden bg-[linear-gradient(180deg,var(--c-bg),color-mix(in_oklab,var(--c-primary)_10%,var(--c-bg)))] px-6 py-8 text-center"
    >
      <Arabesque
        tokens={tokens}
        className="pointer-events-none absolute inset-0 size-full opacity-40 motion-safe:animate-[spin_70s_linear_infinite]"
        opacity={0.18}
      />
      <Particles preset="sparkles" count={16} className="opacity-40" />

      <header className="relative z-10 pt-4">
        <p className="text-[0.56rem] tracking-[0.42em] text-[var(--c-muted)] uppercase">
          {data.label || t('cover.invitationOf')}
        </p>
        <p dir="rtl" className="mt-2 text-sm text-[var(--c-accent)]">
          بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
        </p>
      </header>

      <div className="relative z-10 w-full max-w-[20rem]">
        <div className="relative px-6 py-8">
          <MihrabArch
            tokens={tokens}
            className="pointer-events-none absolute inset-0 size-full"
            opacity={0.75}
          />
          <CrescentStar tokens={tokens} className="mx-auto mb-2 h-8 w-12" />
          <p className="font-display text-[1.35rem] leading-snug tracking-[0.06em] text-[var(--c-primary)] uppercase">
            {couple?.bride.name || 'Mempelai'}
          </p>
          <p className="font-script my-1 text-lg text-[var(--c-accent)]">&amp;</p>
          <p className="font-display text-[1.35rem] leading-snug tracking-[0.06em] text-[var(--c-primary)] uppercase">
            {couple?.groom.name || 'Mempelai'}
          </p>
          {mainEvent ? (
            <p className="mt-3 text-[0.6rem] tracking-[0.24em] text-[var(--c-muted)] uppercase">
              {formatEventDate(mainEvent)}
            </p>
          ) : null}
        </div>
      </div>

      <div className="relative z-10 w-full max-w-[19rem] rounded-[var(--radius)] border border-[var(--c-accent)]/50 bg-[var(--c-surface)]/95 px-5 py-4 backdrop-blur">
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
          className="mt-3 min-h-11 w-full rounded-[var(--radius)] bg-[var(--c-primary)] px-5 text-[0.66rem] font-semibold tracking-[0.28em] text-[var(--c-surface)] uppercase"
        >
          {t('cover.open')}
        </button>
      </div>

      <OpeningGate type="door" isPlaying={Boolean(coverActions?.isOpening)} durationMs={1400} />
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
      <p className="font-display text-2xl leading-tight tracking-[0.08em] text-[var(--c-primary)] uppercase">
        {couple?.bride.name || t('couple.brideLabel')}
        <span className="mx-2 text-[var(--c-accent)]">&amp;</span>
        {couple?.groom.name || t('couple.groomLabel')}
      </p>
      {data.tagline ? (
        <p className="mt-2 text-[0.64rem] tracking-[0.26em] uppercase opacity-70">{data.tagline}</p>
      ) : null}
      {mainEvent ? (
        <p className="mt-1 text-xs opacity-75">
          {formatEventDate(mainEvent)} · {mainEvent.venue}
        </p>
      ) : null}
    </>
  );

  if (preset === 'hero-full') {
    return (
      <Section id="hero" layout="hero-full" className="px-0 py-0">
        <div className="relative h-[58vh] min-h-[360px] w-full overflow-hidden">
          <Photo
            src={data.photo}
            alt={t('hero.photoAlt')}
            art="scene"
            aspect="h-full"
            rounded="rounded-none"
            monogram={(couple?.bride.name || 'L').slice(0, 1)}
            className="h-full"
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_oklab,var(--c-bg)_94%,transparent),transparent_60%)]" />
        </div>
        <div className="-mt-12 px-6 pb-3 text-center">
          <Reveal>{names}</Reveal>
        </div>
      </Section>
    );
  }

  return (
    <Section id="hero" layout="hero-framed" className="px-6">
      <Reveal>
        <div className="relative mx-auto w-full max-w-[20rem]">
          <div className="relative overflow-hidden rounded-t-[999px] rounded-b-[var(--radius)]">
            <Photo
              src={data.photo}
              alt={t('hero.photoAlt')}
              art="scene"
              aspect="aspect-[3/4]"
              rounded="rounded-none"
              monogram={(couple?.bride.name || 'L').slice(0, 1)}
            />
          </div>
          <MihrabArch
            tokens={tokens}
            className="pointer-events-none absolute -inset-1 size-[calc(100%+0.5rem)]"
            opacity={0.7}
          />
        </div>
        <div className="mt-6 text-center">{names}</div>
      </Reveal>
    </Section>
  );
}

function Quote({ data, tokens }: SectionProps<'quote'>) {
  if (!data.text && !data.arabic) return null;
  return (
    <Section id="quote">
      <Reveal>
        <div className="relative overflow-hidden rounded-[var(--radius)] border border-[var(--c-accent)]/45 bg-[var(--c-surface)] px-5 py-8 text-center">
          <Tessellation tokens={tokens} />
          <div className="relative">
            {data.arabic ? (
              <p dir="rtl" lang="ar" className="text-xl leading-[2.1] text-[var(--c-primary)]">
                {data.arabic}
              </p>
            ) : null}
            <p className="mt-3 text-sm leading-relaxed">{data.text}</p>
            {data.source ? (
              <p className="mt-3 text-[0.6rem] tracking-[0.28em] text-[var(--c-muted)] uppercase">
                {data.source}
              </p>
            ) : null}
            <CrescentStar tokens={tokens} className="mx-auto mt-4 h-6 w-10" />
          </div>
        </div>
      </Reveal>
    </Section>
  );
}

function Couple({ data, layout }: SectionProps<'couple'>) {
  const { t } = useLanguage();
  const stacked = (layout ?? 'couple-side') === 'couple-stacked';

  const person = (role: string, people: (typeof data)['bride'], delay: number) => (
    <Reveal delay={delay} className="text-center">
      <div className="relative mx-auto w-40">
        <div className="overflow-hidden rounded-t-[999px] rounded-b-[var(--radius)]">
          <Photo
            src={people.photo}
            alt={people.full || people.name}
            aspect="aspect-[3/4]"
            rounded="rounded-none"
          />
        </div>
      </div>
      <p className="mt-3 text-[0.56rem] tracking-[0.3em] text-[var(--c-muted)] uppercase">{role}</p>
      <p className="font-display mt-1 text-lg leading-tight text-[var(--c-primary)]">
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
          <span aria-hidden="true" className="h-px w-12 bg-[var(--c-accent)]/60" />
          <span aria-hidden="true" className="size-1.5 rotate-45 bg-[var(--c-accent)]" />
          <span aria-hidden="true" className="h-px w-12 bg-[var(--c-accent)]/60" />
        </div>
        {person(t('couple.groomLabel'), data.groom, 0.1)}
      </div>
    </Section>
  );
}

function Gallery({ data, layout }: SectionProps<'gallery'>) {
  const { t } = useLanguage();
  const preset = layout ?? 'gallery-grid';
  if (data.length === 0) return null;

  return (
    <Section id="gallery" layout={preset}>
      <SectionTitle eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} />
      <div
        className={
          preset === 'gallery-masonry' ? 'columns-2 gap-3 [&>*]:mb-3' : 'grid grid-cols-2 gap-3'
        }
      >
        {data.map((item, index) => (
          <Reveal key={`${item.url}-${index}`} delay={index * 0.05}>
            <div className="overflow-hidden rounded-t-[999px] rounded-b-[var(--radius)] border border-[var(--c-accent)]/35">
              <Photo
                src={item.url}
                alt={item.alt}
                aspect="aspect-[3/4]"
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
  quote: Quote,
  couple: Couple,
  gallery: Gallery,
};

/** Ornamen latar: pola geometris berotasi sangat lambat + kilau emas halus. */
export function Decor({ tokens }: { tokens: ThemeTokens }) {
  return (
    <div className="absolute inset-0">
      <Arabesque
        tokens={tokens}
        opacity={0.09}
        className="absolute -top-16 -right-16 size-[26rem] motion-safe:animate-[spin_80s_linear_infinite]"
      />
      <Arabesque
        tokens={tokens}
        opacity={0.06}
        className="absolute top-[58%] -left-20 size-[22rem] motion-safe:animate-[spin_100s_linear_infinite_reverse]"
      />
      <Particles preset="sparkles" count={14} className="opacity-25" />
    </div>
  );
}
