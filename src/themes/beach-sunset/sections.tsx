'use client';

import type { SectionProps, ThemeSections, ThemeTokens } from '@/themes/_core/contract';
import { usePageVisibility } from '@/themes/_core/motion/usePageVisibility';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { formatEventDate } from '@/lib/date';
import { OceanWave } from '@/themes/_shared/ornaments';
import { Photo, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';

/**
 * Beach Sunset — "Senja Pantai" (docs/19 §11).
 * Ciri: gradasi langit senja, ombak SVG berlapis yang bergerak sangat pelan,
 * tepi foto bergelombang, kartu pasir. Intensitas medium (tanpa partikel).
 */

/** Pembuka khas: ombak naik menyapu layar lalu surut. */
function WaveSweep({ playing, tokens }: { playing: boolean; tokens: ThemeTokens }) {
  if (!playing) return null;
  return (
    <div
      aria-hidden="true"
      data-testid="opening-wave"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      <div className="absolute inset-0 motion-safe:animate-[wave-sweep_1600ms_var(--ease)_both]">
        <OceanWave
          tokens={tokens}
          className="absolute inset-x-0 bottom-0 h-2/3 w-full"
          opacity={1}
        />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-[var(--c-primary)] opacity-90" />
      </div>
      <div className="absolute inset-0 bg-[var(--c-bg)] motion-safe:animate-[fade-up-out_1600ms_ease-in_both]" />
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
      className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden bg-[linear-gradient(180deg,var(--c-bg),color-mix(in_oklab,var(--c-accent)_22%,var(--c-bg)))] px-6 py-9 text-center"
    >
      <OceanWave
        tokens={tokens}
        opacity={0.25}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full motion-safe:animate-[wave-roll_14s_ease-in-out_infinite_alternate]"
      />

      <header className="relative z-10 w-full">
        <p className="text-[0.56rem] tracking-[0.44em] text-[var(--c-muted)] uppercase">
          {data.label || t('cover.invitationOf')}
        </p>
      </header>

      <div className="relative z-10 space-y-2">
        <p className="font-script text-3xl leading-none text-[var(--c-primary)]">
          {couple?.bride.name || 'Mempelai'}
        </p>
        <p className="text-[0.6rem] tracking-[0.4em] text-[var(--c-muted)] uppercase">&amp;</p>
        <p className="font-script text-3xl leading-none text-[var(--c-primary)]">
          {couple?.groom.name || 'Mempelai'}
        </p>
        {mainEvent ? (
          <p className="pt-2 text-[0.6rem] tracking-[0.26em] text-[var(--c-muted)] uppercase">
            {formatEventDate(mainEvent)}
          </p>
        ) : null}
      </div>

      <div className="relative z-10 w-full max-w-[19rem] rounded-[var(--radius)] border border-[var(--c-accent)]/45 bg-[var(--c-surface)]/95 px-5 py-4">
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
          className="mt-3 min-h-11 w-full rounded-full bg-[var(--c-primary)] px-5 text-[0.66rem] font-semibold tracking-[0.26em] text-[var(--c-surface)] uppercase"
        >
          {t('cover.open')}
        </button>
      </div>

      <WaveSweep playing={Boolean(coverActions?.isOpening)} tokens={tokens} />
    </section>
  );
}

function Hero({ data, invitation, layout, tokens }: SectionProps<'hero'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];
  const preset = layout ?? 'hero-split';

  const names = (
    <>
      <p className="font-script text-4xl leading-none text-[var(--c-primary)]">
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
          <div className="absolute inset-0 bg-[linear-gradient(to_top,var(--c-bg)_4%,transparent_62%)]" />
          <OceanWave
            tokens={tokens}
            opacity={0.4}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full"
          />
        </div>
        <div className="-mt-10 px-6 pb-3 text-center">
          <Reveal>{names}</Reveal>
        </div>
      </Section>
    );
  }

  return (
    <Section id="hero" layout="hero-split" className="px-6">
      <Reveal>
        <div className="text-center">{names}</div>
      </Reveal>
      <div className="relative mt-5">
        <div className="overflow-hidden rounded-b-[calc(var(--radius)+40px)]">
          <Photo
            src={data.photo}
            alt={t('hero.photoAlt')}
            art="scene"
            aspect="aspect-[4/5]"
            rounded="rounded-none"
            monogram={(couple?.bride.name || 'L').slice(0, 1)}
          />
        </div>
        <OceanWave
          tokens={tokens}
          opacity={0.5}
          className="pointer-events-none absolute inset-x-0 -bottom-2 h-14 w-full"
        />
      </div>
    </Section>
  );
}

function Couple({ data, layout }: SectionProps<'couple'>) {
  const { t } = useLanguage();
  const stacked = (layout ?? 'couple-side') === 'couple-stacked';

  const person = (role: string, people: (typeof data)['bride']) => (
    <div className="text-center">
      <div className="mx-auto w-36 overflow-hidden rounded-t-full rounded-b-[calc(var(--radius)+10px)] border border-[var(--c-accent)]/40">
        <Photo
          src={people.photo}
          alt={people.full || people.name}
          aspect="aspect-[3/4]"
          rounded="rounded-none"
        />
      </div>
      <p className="mt-3 text-[0.55rem] tracking-[0.32em] text-[var(--c-muted)] uppercase">
        {role}
      </p>
      <p className="font-script mt-1 text-2xl text-[var(--c-primary)]">{people.name}</p>
      <p className="text-[0.72rem] font-medium">{people.full}</p>
      {people.father || people.mother ? (
        <p className="mt-1 text-[0.66rem] leading-relaxed text-[var(--c-muted)]">
          {[people.father, people.mother].filter(Boolean).join(' & ')}
        </p>
      ) : null}
    </div>
  );

  return (
    <Section id="couple" layout={stacked ? 'couple-stacked' : 'couple-side'}>
      <SectionTitle eyebrow={t('couple.eyebrow')} title={t('couple.title')} />
      <div className={stacked ? 'space-y-10' : 'grid grid-cols-2 gap-4'}>
        {person(t('couple.brideLabel'), data.bride)}
        {person(t('couple.groomLabel'), data.groom)}
      </div>
    </Section>
  );
}

function Gallery({ data, layout }: SectionProps<'gallery'>) {
  const { t } = useLanguage();
  const preset = layout ?? 'gallery-filmstrip';
  if (data.length === 0) return null;
  const strip = preset === 'gallery-filmstrip';

  return (
    <Section id="gallery" layout={preset}>
      <SectionTitle eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} />
      <div
        className={
          strip
            ? 'flex snap-x snap-mandatory gap-3 overflow-x-auto rounded-[var(--radius)] border-y-2 border-[var(--c-accent)]/30 px-2 py-3'
            : 'grid grid-cols-2 gap-3'
        }
      >
        {data.map((item, index) => (
          <Reveal
            key={`${item.url}-${index}`}
            delay={index * 0.04}
            className={strip ? 'w-[56%] min-w-[56%] shrink-0 snap-center' : undefined}
          >
            <div className="overflow-hidden rounded-t-[calc(var(--radius)+18px)] rounded-b-[var(--radius)] border border-[var(--c-accent)]/30">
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

function Closing({ data }: SectionProps<'closing'>) {
  const { t } = useLanguage();
  return (
    <Section id="closing" className="px-6 pb-20 text-center">
      <Reveal>
        <p className="text-sm leading-relaxed text-[var(--c-muted)]">
          {data.text || t('closing.thanks')}
        </p>
        <p className="font-script mt-3 text-2xl text-[var(--c-primary)]">{data.signature}</p>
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

/** Ornamen latar: ombak berlapis yang bergerak sangat pelan (transform saja). */
export function Decor({ tokens }: { tokens: ThemeTokens }) {
  const visible = usePageVisibility();
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ animationPlayState: visible ? undefined : 'paused' }}
      data-tab-hidden={visible ? undefined : 'true'}
    >
      <OceanWave
        tokens={tokens}
        opacity={0.1}
        className="absolute inset-x-0 top-[38%] h-32 w-full motion-safe:animate-[wave-roll_18s_ease-in-out_infinite_alternate]"
      />
      <OceanWave
        tokens={tokens}
        opacity={0.08}
        className="absolute inset-x-0 top-[72%] h-28 w-full motion-safe:animate-[wave-roll_24s_ease-in-out_infinite_alternate-reverse]"
      />
    </div>
  );
}
