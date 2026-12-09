'use client';

import type { SectionProps, ThemeSections, ThemeTokens } from '@/themes/_core/contract';
import { Particles } from '@/themes/_core/motion/Particles';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { usePageVisibility } from '@/themes/_core/motion/usePageVisibility';
import { formatEventDate } from '@/lib/date';
import { CandiBentar, Kamboja, KarangBentulu, Penjor } from '@/themes/_shared/ornaments';
import { Photo, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';

/**
 * Bali Ornament — "Candi Bentar" (docs/19 §6).
 * Ciri: gerbang candi bentar membelah saat dibuka, ukiran karang bentulu,
 * penjor berayun, kelopak kamboja jatuh, bingkai gapura.
 * Gerak: sway pelan (transform), kelopak 24 partikel, intensitas high.
 */

/** Pembuka khas: dua menara candi bergeser keluar + pola ukir memudar. */
function GateOpening({ playing, tokens }: { playing: boolean; tokens: ThemeTokens }) {
  if (!playing) return null;
  return (
    <div
      aria-hidden="true"
      data-testid="opening-gate"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      <div className="absolute inset-0 bg-[var(--c-bg)]" />
      <div
        className="absolute inset-y-0 left-0 w-1/2 motion-safe:animate-[gate-left_1500ms_var(--ease)_both]"
        style={{ backgroundColor: 'var(--c-surface)' }}
      >
        <CandiBentar
          tokens={tokens}
          opacity={0.5}
          className="absolute right-0 bottom-0 h-full w-full"
        />
      </div>
      <div
        className="absolute inset-y-0 right-0 w-1/2 motion-safe:animate-[gate-right_1500ms_var(--ease)_both]"
        style={{ backgroundColor: 'var(--c-surface)' }}
      >
        <CandiBentar
          tokens={tokens}
          opacity={0.5}
          className="absolute bottom-0 left-0 h-full w-full"
        />
      </div>
      <div className="absolute inset-0 motion-safe:animate-[fade-up-out_900ms_linear_both]">
        <KarangBentulu
          tokens={tokens}
          opacity={0.35}
          className="absolute inset-x-0 top-10 h-24 w-full"
        />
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
      className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden bg-[linear-gradient(180deg,var(--c-bg),color-mix(in_oklab,var(--c-accent)_12%,var(--c-bg)))] px-6 py-8 text-center"
    >
      <Particles
        preset="petals"
        count={24}
        colors={['#fdf3e3', '#f7e7c8', '#e8d3a9']}
        className="opacity-50"
      />
      <Penjor
        tokens={tokens}
        opacity={0.5}
        className="absolute bottom-0 -left-1 h-64 w-20 motion-safe:animate-[ornament-sway_12s_ease-in-out_infinite_alternate]"
      />
      <Penjor
        tokens={tokens}
        opacity={0.35}
        className="absolute -right-1 bottom-0 h-56 w-20 -scale-x-100 motion-safe:animate-[ornament-sway_14s_ease-in-out_infinite_alternate-reverse]"
      />

      <header className="relative z-10 w-full">
        <KarangBentulu
          tokens={tokens}
          opacity={0.45}
          className="mx-auto h-16 w-full max-w-[18rem]"
        />
        <p className="mt-1 text-[0.56rem] tracking-[0.4em] text-[var(--c-muted)] uppercase">
          {data.label || t('cover.invitationOf')}
        </p>
      </header>

      <div className="relative z-10 flex w-full items-center justify-center gap-1">
        <CandiBentar
          tokens={tokens}
          opacity={0.55}
          className="absolute inset-x-0 top-1/2 h-40 w-full -translate-y-1/2"
        />
        <div className="space-y-2 px-10">
          <p className="font-display text-[1.45rem] leading-tight tracking-[0.08em] text-[var(--c-primary)] uppercase">
            {couple?.bride.name || 'Mempelai'}
          </p>
          <p className="font-script text-base text-[var(--c-accent)]">lan</p>
          <p className="font-display text-[1.45rem] leading-tight tracking-[0.08em] text-[var(--c-primary)] uppercase">
            {couple?.groom.name || 'Mempelai'}
          </p>
          {mainEvent ? (
            <p className="pt-2 text-[0.6rem] tracking-[0.26em] text-[var(--c-muted)] uppercase">
              {formatEventDate(mainEvent)}
            </p>
          ) : null}
        </div>
      </div>

      <div className="relative z-10 w-full max-w-[19rem] rounded-[var(--radius)] border border-[var(--c-accent)]/55 bg-[var(--c-surface)]/95 px-5 py-4">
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

      <GateOpening playing={Boolean(coverActions?.isOpening)} tokens={tokens} />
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
      <p className="font-display text-xl leading-tight tracking-[0.08em] text-[var(--c-primary)] uppercase">
        {couple?.bride.name || t('couple.brideLabel')}
        <span className="mx-2 text-[var(--c-accent)]">·</span>
        {couple?.groom.name || t('couple.groomLabel')}
      </p>
      {data.tagline ? (
        <p className="mt-2 text-[0.64rem] tracking-[0.26em] uppercase opacity-70">{data.tagline}</p>
      ) : null}
      {mainEvent ? (
        <p className="mt-1 text-xs opacity-80">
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
          <div className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_oklab,var(--c-bg)_95%,transparent),transparent_58%)]" />
          <KarangBentulu
            tokens={tokens}
            opacity={0.3}
            className="pointer-events-none absolute inset-x-0 top-0 h-16 w-full"
          />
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
        <div className="mx-auto w-full max-w-[20rem]">
          <div className="relative rounded-t-[999px] rounded-b-[calc(var(--radius)+8px)] border-2 border-[var(--c-accent)]/60 p-1.5">
            <div className="overflow-hidden rounded-t-[999px] rounded-b-[calc(var(--radius)+4px)]">
              <Photo
                src={data.photo}
                alt={t('hero.photoAlt')}
                art="scene"
                aspect="aspect-[3/4]"
                rounded="rounded-none"
                monogram={(couple?.bride.name || 'L').slice(0, 1)}
              />
            </div>
            <Kamboja
              tokens={tokens}
              opacity={0.75}
              className="absolute -top-3 left-1/2 size-8 -translate-x-1/2"
            />
          </div>
          <div className="mt-5 text-center">{names}</div>
        </div>
      </Reveal>
    </Section>
  );
}

function Quote({ data, tokens }: SectionProps<'quote'>) {
  if (!data.text && !data.arabic) return null;
  return (
    <Section id="quote" className="px-6">
      <Reveal>
        <div className="relative overflow-hidden rounded-[var(--radius)] border border-[var(--c-accent)]/50 bg-[var(--c-surface)] px-5 py-8 text-center">
          <KarangBentulu
            tokens={tokens}
            opacity={0.2}
            className="pointer-events-none absolute inset-x-0 top-0 h-14 w-full"
          />
          <div className="relative">
            <Kamboja tokens={tokens} opacity={0.6} className="mx-auto mb-2 size-7" />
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

function Couple({ data, layout, tokens }: SectionProps<'couple'>) {
  const { t } = useLanguage();
  const stacked = (layout ?? 'couple-side') === 'couple-stacked';

  const person = (role: string, people: (typeof data)['bride'], delay: number) => (
    <Reveal delay={delay} className="text-center">
      <div className="relative mx-auto w-36 rounded-t-[999px] rounded-b-[var(--radius)] border border-[var(--c-accent)]/55 p-1">
        <div className="overflow-hidden rounded-t-[999px] rounded-b-[calc(var(--radius)-4px)]">
          <Photo
            src={people.photo}
            alt={people.full || people.name}
            aspect="aspect-[3/4]"
            rounded="rounded-none"
          />
        </div>
      </div>
      <p className="mt-3 text-[0.56rem] tracking-[0.3em] text-[var(--c-muted)] uppercase">{role}</p>
      <p className="font-display mt-1 text-base leading-tight text-[var(--c-primary)]">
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
            <Kamboja tokens={tokens} opacity={0.6} className="size-6" />
          </div>
        ) : null}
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
            <div className="overflow-hidden rounded-t-[999px] rounded-b-[var(--radius)] border border-[var(--c-accent)]/40">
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

/** Ornamen latar: penjor berayun + kelopak kamboja; animasi berhenti saat tab disembunyikan. */
export function Decor({ tokens }: { tokens: ThemeTokens }) {
  const visible = usePageVisibility();
  return (
    <div
      className="absolute inset-0"
      style={{ animationPlayState: visible ? undefined : 'paused' }}
      data-tab-hidden={visible ? undefined : 'true'}
    >
      <Penjor
        tokens={tokens}
        opacity={0.12}
        className="absolute top-[18%] -left-4 h-56 w-16 motion-safe:animate-[ornament-sway_13s_ease-in-out_infinite_alternate]"
      />
      <Penjor
        tokens={tokens}
        opacity={0.1}
        className="absolute top-[46%] -right-4 h-64 w-16 -scale-x-100 motion-safe:animate-[ornament-sway_16s_ease-in-out_infinite_alternate-reverse]"
      />
      <KarangBentulu
        tokens={tokens}
        opacity={0.09}
        className="absolute inset-x-0 top-[70%] h-24 w-full"
      />
      <Particles
        preset="petals"
        count={20}
        colors={['#fdf3e3', '#f2e2c2']}
        className="opacity-35"
      />
    </div>
  );
}
