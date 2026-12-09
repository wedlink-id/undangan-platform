'use client';

import type { SectionProps, ThemeSections, ThemeTokens } from '@/themes/_core/contract';
import { usePageVisibility } from '@/themes/_core/motion/usePageVisibility';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { formatEventDate } from '@/lib/date';
import { LeafVine, WoodTexture } from '@/themes/_shared/ornaments';
import { Photo, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';

/**
 * Rustic Wood — "Rustic Kayu & Lampu" (docs/19 §12).
 * Ciri: papan kayu bertekstur, lampu string berkedip lembut, foto digantung
 * di tali, kartu kraft bertepi sobek, tulisan script seperti kapur.
 * Intensitas medium.
 */

/** Deretan lampu string: kabel + bohlam, kedip bergiliran lewat animasi opacity. */
function StringLights({ className = '' }: { className?: string }) {
  return (
    <div
      className={`pointer-events-none flex items-start justify-center gap-3 ${className}`}
      aria-hidden="true"
    >
      <span className="mt-2 h-px w-1/4 bg-[var(--c-text)]/25" />
      {[0, 1, 2, 3, 4].map((index) => (
        <span
          key={index}
          className="size-2 rounded-full bg-[var(--c-accent)] shadow-[0_0_10px_2px_color-mix(in_oklab,var(--c-accent)_55%,transparent)] motion-safe:animate-[string-flicker_4s_ease-in-out_infinite]"
          style={{ animationDelay: `${index * 0.4}s` }}
        />
      ))}
      <span className="mt-2 h-px w-1/4 bg-[var(--c-text)]/25" />
    </div>
  );
}

/** Pembuka khas: gulungan kertas kraft terbentang dari atas. */
function KraftUnroll({ playing }: { playing: boolean }) {
  if (!playing) return null;
  return (
    <div
      aria-hidden="true"
      data-testid="opening-kraft"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      <div className="absolute inset-0 bg-[var(--c-bg)]" />
      <div className="absolute inset-x-0 top-0 mx-auto w-full origin-top bg-[color-mix(in_oklab,var(--c-surface)_94%,var(--c-accent))] motion-safe:animate-[kraft-unroll_1400ms_var(--ease)_both]">
        <div className="h-[100dvh]" />
      </div>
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
      className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden bg-[var(--c-bg)] px-6 py-8 text-center"
    >
      <WoodTexture
        tokens={tokens}
        opacity={0.14}
        className="pointer-events-none absolute inset-0 size-full"
      />
      <StringLights className="relative z-10 w-full" />

      <header className="relative z-10 w-full">
        <p className="text-[0.56rem] tracking-[0.42em] text-[var(--c-muted)] uppercase">
          {data.label || t('cover.invitationOf')}
        </p>
      </header>

      <div className="relative z-10 space-y-2">
        <p className="font-script text-3xl leading-none text-[var(--c-primary)]">
          {couple?.bride.name || 'Mempelai'}
        </p>
        <p className="font-display text-sm tracking-[0.4em] text-[var(--c-muted)] uppercase">
          &amp;
        </p>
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
          className="mt-3 min-h-11 w-full rounded-[var(--radius)] bg-[var(--c-primary)] px-5 text-[0.66rem] font-semibold tracking-[0.26em] text-[var(--c-surface)] uppercase"
        >
          {t('cover.open')}
        </button>
      </div>

      <LeafVine
        tokens={tokens}
        opacity={0.3}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-12 w-full"
      />
      <KraftUnroll playing={Boolean(coverActions?.isOpening)} />
    </section>
  );
}

function Hero({ data, invitation, layout }: SectionProps<'hero'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];
  const preset = layout ?? 'hero-framed';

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

  const hungPhoto = (
    <div className="relative mx-auto w-full max-w-[18rem]">
      <StringLights className="w-full" />
      <div className="mx-auto mt-1 w-[86%] bg-[var(--c-surface)] p-2 pb-6 shadow-[0_16px_30px_-22px_rgba(0,0,0,0.6)] motion-safe:animate-[float-slow_10s_ease-in-out_infinite_alternate]">
        <span
          aria-hidden="true"
          className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-sm bg-[var(--c-muted)]"
        />
        <Photo
          src={data.photo}
          alt={t('hero.photoAlt')}
          art="scene"
          aspect="aspect-[4/5]"
          rounded="rounded-none"
          monogram={(couple?.bride.name || 'L').slice(0, 1)}
        />
      </div>
    </div>
  );

  if (preset === 'hero-arch') {
    return (
      <Section id="hero" layout="hero-arch" className="px-6">
        <Reveal>
          <div className="mx-auto w-full max-w-[19rem]">
            <div className="rounded-t-[999px] rounded-b-[var(--radius)] border border-[var(--c-accent)]/50 p-2">
              <div className="overflow-hidden rounded-t-[999px] rounded-b-[calc(var(--radius)-2px)]">
                <Photo
                  src={data.photo}
                  alt={t('hero.photoAlt')}
                  art="scene"
                  aspect="aspect-[3/4]"
                  rounded="rounded-none"
                  monogram={(couple?.bride.name || 'L').slice(0, 1)}
                />
              </div>
            </div>
            <div className="mt-5 text-center">{names}</div>
          </div>
        </Reveal>
      </Section>
    );
  }

  return (
    <Section id="hero" layout="hero-framed" className="px-6">
      <Reveal>{hungPhoto}</Reveal>
      <div className="mt-5 text-center">{names}</div>
    </Section>
  );
}

function Couple({ data, layout }: SectionProps<'couple'>) {
  const { t } = useLanguage();
  const carousel = (layout ?? 'couple-carousel') === 'couple-carousel';

  const person = (role: string, people: (typeof data)['bride']) => (
    <div className="rounded-[var(--radius)] border border-[var(--c-accent)]/35 bg-[var(--c-surface)]/92 p-4 text-center">
      <div className="mx-auto w-32 overflow-hidden">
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
    <Section id="couple" layout={carousel ? 'couple-carousel' : 'couple-stacked'}>
      <SectionTitle eyebrow={t('couple.eyebrow')} title={t('couple.title')} />
      {carousel ? (
        <ul className="flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto pb-2">
          <li className="w-[82%] min-w-[82%] shrink-0 snap-center">
            {person(t('couple.brideLabel'), data.bride)}
          </li>
          <li className="w-[82%] min-w-[82%] shrink-0 snap-center">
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
  const strip = preset === 'gallery-filmstrip';

  return (
    <Section id="gallery" layout={preset}>
      <SectionTitle eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} />
      <div
        className={
          strip
            ? 'flex snap-x snap-mandatory gap-4 overflow-x-auto border-t border-dashed border-[var(--c-text)]/25 px-1 pt-3'
            : 'columns-2 gap-3 [&>*]:mb-3'
        }
      >
        {data.map((item, index) => (
          <Reveal
            key={`${item.url}-${index}`}
            delay={index * 0.04}
            className={strip ? 'w-[58%] min-w-[58%] shrink-0 snap-center' : undefined}
          >
            <div className="relative bg-[var(--c-surface)] p-2 pb-5 shadow-[0_14px_28px_-22px_rgba(0,0,0,0.55)]">
              <span
                aria-hidden="true"
                className="absolute -top-1.5 left-1/2 size-2 -translate-x-1/2 rounded-sm bg-[var(--c-muted)]"
              />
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

/** Ornamen latar: serat kayu tipis + sulur daun; animasi dijeda saat tab tersembunyi. */
export function Decor({ tokens }: { tokens: ThemeTokens }) {
  const visible = usePageVisibility();
  return (
    <div
      className="absolute inset-0"
      style={{ animationPlayState: visible ? undefined : 'paused' }}
      data-tab-hidden={visible ? undefined : 'true'}
    >
      <WoodTexture tokens={tokens} opacity={0.07} className="absolute inset-0 size-full" />
      <LeafVine
        tokens={tokens}
        opacity={0.15}
        className="absolute inset-x-0 top-[34%] h-16 w-full"
      />
      <LeafVine
        tokens={tokens}
        opacity={0.1}
        className="absolute inset-x-0 top-[76%] h-14 w-full -scale-x-100"
      />
    </div>
  );
}
