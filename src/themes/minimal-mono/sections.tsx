'use client';

import type { SectionProps, ThemeSections } from '@/themes/_core/contract';
import { OpeningGate } from '@/themes/_core/openings/OpeningGate';
import { formatEventDate } from '@/lib/date';
import { OrnamentDivider } from '@/themes/_shared/ui';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';

/**
 * Minimal Mono — editorial hitam-putih.
 * Ciri: huruf besar, garis hairline, angka indeks, foto grayscale, tanpa ornamen.
 */

function MonoLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[0.6rem] font-medium tracking-[0.42em] uppercase opacity-70">{children}</p>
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
      className="relative flex min-h-dvh flex-col justify-between border-x border-black/10 bg-[var(--c-bg)] px-7 py-10"
    >
      <header className="space-y-2">
        <MonoLabel>{data.label || t('cover.invitationOf')}</MonoLabel>
        <div className="h-px w-full bg-current/25" />
      </header>

      <div className="space-y-6">
        <h1 className="font-display text-[2.9rem] leading-[0.95] tracking-[-0.02em] uppercase">
          <span className="block">{couple?.bride.name || 'Mempelai'}</span>
          <span className="my-1 block text-lg tracking-[0.4em] opacity-70">dan</span>
          <span className="block">{couple?.groom.name || 'Mempelai'}</span>
        </h1>
        {mainEvent ? (
          <p className="max-w-[16rem] text-xs leading-relaxed tracking-[0.16em] uppercase opacity-70">
            {formatEventDate(mainEvent)}
          </p>
        ) : null}
      </div>

      <footer className="space-y-4">
        <div className="h-px w-full bg-current/25" />
        {coverActions?.showGuestName !== false ? (
          <div data-testid="cover-guest-name">
            <MonoLabel>{t('cover.dear')}</MonoLabel>
            <p className="mt-1 text-sm font-semibold">
              {coverActions?.guestName || guest?.name || 'Tamu Undangan'}
            </p>
          </div>
        ) : null}
        <button
          type="button"
          data-testid="open-invitation"
          onClick={coverActions?.onOpen}
          className="flex min-h-12 w-full items-center justify-between border border-current px-4 text-[0.7rem] font-semibold tracking-[0.3em] uppercase"
        >
          {t('cover.open')}
          <span aria-hidden="true">→</span>
        </button>
      </footer>

      <OpeningGate type="fade" isPlaying={Boolean(coverActions?.isOpening)} durationMs={1100} />
    </section>
  );
}

function Hero({ data, invitation }: SectionProps<'hero'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];

  return (
    <section id="hero" data-testid="section-hero" className="border-x border-black/10">
      <div className="relative h-[58vh] min-h-[340px] overflow-hidden bg-[#e7e5e4] grayscale">
        {data.photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- aset tema statis
          <img
            src={data.photo}
            alt={t('hero.photoAlt')}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="grid h-full place-items-center bg-[linear-gradient(160deg,#d6d3d1,#a8a29e)]">
            <span className="font-display text-6xl text-white/70">
              {(couple?.bride.name || 'L').slice(0, 1)}
              <span className="mx-1 text-3xl">/</span>
              {(couple?.groom.name || 'B').slice(0, 1)}
            </span>
          </div>
        )}
      </div>

      <div className="space-y-3 px-7 py-8">
        <MonoLabel>{data.tagline || t('hero.taglineFallback')}</MonoLabel>
        <p className="font-display text-3xl leading-tight">
          {couple?.bride.name} &amp; {couple?.groom.name}
        </p>
        {mainEvent ? (
          <p className="text-xs tracking-[0.18em] uppercase opacity-70">
            {formatEventDate(mainEvent)} — {mainEvent.venue}
          </p>
        ) : null}
      </div>
    </section>
  );
}

function Quote({ data }: SectionProps<'quote'>) {
  return (
    <section id="quote" data-testid="section-quote" className="border-x border-black/10 px-7 py-14">
      <div className="flex gap-4">
        <span className="font-display text-xs tracking-[0.2em] opacity-70">01</span>
        <div className="space-y-3">
          <blockquote className="font-display text-xl leading-snug text-balance">
            “{data.text}”
          </blockquote>
          {data.source ? (
            <p className="text-[0.65rem] tracking-[0.28em] uppercase opacity-60">{data.source}</p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function Couple({ data, invitation }: SectionProps<'couple'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple ?? data;
  const people = [couple.bride, couple.groom];

  return (
    <section
      id="couple"
      data-testid="section-couple"
      className="border-x border-black/10 px-7 py-14"
    >
      <MonoLabel>{t('couple.eyebrow')}</MonoLabel>
      <div className="mt-6 space-y-8">
        {people.map((person, index) => (
          <article key={index} className="flex gap-4 border-t border-current/20 pt-4">
            <span className="font-display text-xs opacity-70">0{index + 1}</span>
            <div className="space-y-1">
              <p className="font-display text-2xl leading-none">{person.name}</p>
              <p className="text-sm font-medium">{person.full}</p>
              <p className="text-xs leading-relaxed opacity-70">
                {[person.birthOrder, person.father, person.mother].filter(Boolean).join(' · ')}
              </p>
              {person.instagram ? (
                <a
                  href={`https://instagram.com/${person.instagram}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-block text-[0.65rem] tracking-[0.2em] uppercase underline underline-offset-4 opacity-70"
                >
                  @{person.instagram}
                </a>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Gallery({ data }: SectionProps<'gallery'>) {
  const { t } = useLanguage();
  if (data.length === 0) return null;
  return (
    <section
      id="gallery"
      data-testid="section-gallery"
      className="border-x border-black/10 px-7 py-12"
    >
      <MonoLabel>{t('gallery.eyebrow')}</MonoLabel>
      <div className="mt-4 grid grid-cols-2 gap-1">
        {data.map((item, index) => (
          <div key={`${item.url}-${index}`} className="aspect-square overflow-hidden bg-[#e7e5e4]">
            {item.url ? (
              // eslint-disable-next-line @next/next/no-img-element -- aset foto tamu
              <img
                src={item.url}
                alt={item.alt || `Foto ${index + 1}`}
                loading="lazy"
                className="h-full w-full object-cover grayscale transition-[filter] duration-500 hover:grayscale-0"
              />
            ) : (
              <div className="grid h-full place-items-center text-[0.6rem] tracking-[0.3em] uppercase opacity-70">
                Foto {index + 1}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function Closing({ data, invitation }: SectionProps<'closing'>) {
  const mainEvent = invitation?.content.events[0];

  return (
    <section
      id="closing"
      data-testid="section-closing"
      className="border-x border-black/10 px-7 py-16"
    >
      <OrnamentDivider className="mb-6 opacity-30" />
      <p className="text-sm leading-relaxed opacity-85">{data.text}</p>
      {mainEvent ? (
        <p className="mt-4 text-[0.65rem] tracking-[0.28em] uppercase opacity-60">
          {formatEventDate(mainEvent)}
        </p>
      ) : null}
      <p className="font-display mt-8 text-2xl tracking-[0.08em] uppercase">{data.signature}</p>
      <p className="mt-1 text-[0.65rem] tracking-[0.2em] uppercase opacity-60">{data.family}</p>
    </section>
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
