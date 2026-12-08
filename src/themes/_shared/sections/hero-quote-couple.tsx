'use client';

import { m } from 'motion/react';
import type { SectionProps } from '@/themes/_core/contract';
import type { PersonData } from '@/lib/zod-schemas/content';
import { useParallax } from '@/themes/_core/motion/useParallax';
import { Ornament } from '@/themes/_core/motion/Ornament';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { formatEventDate } from '@/lib/date';
import { OrnamentDivider, Photo, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';

/**
 * Hero dengan preset tata letak (docs/19 §A):
 * - hero-full  : foto menutup layar, nama menimpanya (default)
 * - hero-framed: foto dalam bingkai lengkung
 * - hero-split : teks di atas, foto di bawah
 */
export function Hero({ data, invitation, layout }: SectionProps<'hero'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];
  const { ref, y } = useParallax(0.1);
  const preset = layout ?? 'hero-full';

  const names = (
    <>
      <p className="font-script text-4xl leading-none" style={{ color: 'var(--c-primary)' }}>
        {couple?.bride.name || t('couple.brideLabel')} &amp;{' '}
        {couple?.groom.name || t('couple.groomLabel')}
      </p>
      {data.tagline ? (
        <p className="mt-3 text-xs tracking-[0.28em] uppercase opacity-70">
          {data.tagline || t('hero.taglineFallback')}
        </p>
      ) : null}
      {mainEvent ? (
        <p className="mt-2 text-sm opacity-80">
          {formatEventDate(mainEvent)} · {mainEvent.venue}
        </p>
      ) : null}
    </>
  );

  const photo = (
    <Photo
      src={data.photo}
      alt={t('hero.photoAlt')}
      aspect={preset === 'hero-split' ? 'aspect-[4/5]' : 'h-full'}
      rounded={preset === 'hero-split' ? 'rounded-[calc(var(--radius)+10px)]' : 'rounded-none'}
      monogram={(couple?.bride.name || 'L').slice(0, 1)}
      className={preset === 'hero-split' ? 'w-full' : 'h-full'}
    />
  );

  if (preset === 'hero-arch') {
    return (
      <Section id="hero" layout="hero-arch" className="px-6">
        <Reveal>
          <div className="mx-auto w-full max-w-[21rem]">
            <div className="relative rounded-t-[999px] rounded-b-[calc(var(--radius)+8px)] border border-[var(--c-accent)]/60 p-2">
              <div className="overflow-hidden rounded-t-[999px] rounded-b-[calc(var(--radius)+4px)]">
                <Photo
                  src={data.photo}
                  alt={t('hero.photoAlt')}
                  aspect="aspect-[3/4]"
                  rounded="rounded-none"
                  monogram={(couple?.bride.name || 'L').slice(0, 1)}
                />
              </div>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 rounded-t-[999px] rounded-b-[var(--radius)] border border-dashed border-[var(--c-accent)]/35"
              />
            </div>
            <div className="mt-5 text-center">{names}</div>
          </div>
        </Reveal>
      </Section>
    );
  }

  if (preset === 'hero-split') {
    return (
      <Section id="hero" data-layout="hero-split" className="px-6">
        <Reveal>
          <div className="text-center">{names}</div>
        </Reveal>
        <div className="mt-6">{photo}</div>
      </Section>
    );
  }

  if (preset === 'hero-framed') {
    return (
      <Section id="hero" data-layout="hero-framed" className="px-6">
        <div className="relative mx-auto w-full max-w-[360px] overflow-hidden rounded-t-[190px] rounded-b-[calc(var(--radius)+12px)] border border-current/10">
          <div ref={ref} className="relative aspect-[3/4] w-full overflow-hidden">
            <m.div style={{ y }} className="absolute inset-[-8%]">
              {photo}
            </m.div>
          </div>
        </div>
        <div className="mt-5 text-center">
          <Reveal>{names}</Reveal>
        </div>
      </Section>
    );
  }

  return (
    <Section id="hero" data-layout="hero-full" className="overflow-hidden px-0 py-0">
      <div ref={ref} className="relative h-[62vh] min-h-[380px] w-full overflow-hidden">
        <m.div style={{ y }} className="absolute inset-[-10%]">
          {photo}
        </m.div>
        <div className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_oklab,var(--c-bg)_92%,transparent),transparent_55%)]" />
      </div>

      <div className="-mt-14 px-6 pb-4 text-center">
        <Reveal>{names}</Reveal>
      </div>
    </Section>
  );
}

export function Quote({ data }: SectionProps<'quote'>) {
  if (!data.text && !data.arabic) return null;

  return (
    <Section id="quote" className="text-center">
      <Reveal>
        <Ornament preset="hairline" className="mx-auto mb-6 h-6 w-40 opacity-40" />
        {data.arabic ? (
          <p className="mb-4 text-xl leading-loose" dir="rtl" lang="ar">
            {data.arabic}
          </p>
        ) : null}
        <blockquote className="font-display text-lg leading-relaxed text-balance italic">
          “{data.text}”
        </blockquote>
        {data.source ? (
          <p className="mt-4 text-xs tracking-[0.2em] uppercase opacity-70">{data.source}</p>
        ) : null}
      </Reveal>
    </Section>
  );
}

function PersonCard({
  person,
  role,
  align,
}: {
  person: PersonData;
  role: string;
  align: 'left' | 'right';
}) {
  const { t } = useLanguage();
  return (
    <div className="space-y-3">
      <Photo src={person.photo} alt={`${role} ${person.name}`} monogram={person.name.slice(0, 1)} />
      <div className={align === 'right' ? 'text-right' : 'text-left'}>
        <p className="font-script text-3xl leading-none" style={{ color: 'var(--c-primary)' }}>
          {person.name}
        </p>
        <p className="mt-1 text-sm font-semibold">{person.full}</p>
        {person.birthOrder || person.father || person.mother ? (
          <p className="mt-1 text-xs leading-relaxed opacity-75">
            {[person.birthOrder, person.father, person.mother]
              .filter(Boolean)
              .join(` ${t('couple.of')} `)}
          </p>
        ) : null}
        {person.instagram ? (
          <a
            href={`https://instagram.com/${person.instagram.replace('@', '')}`}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-1 inline-block text-xs underline underline-offset-4 opacity-80"
          >
            @{person.instagram.replace('@', '')}
          </a>
        ) : null}
      </div>
    </div>
  );
}

/** Couple dengan preset berdampingan (default), bertumpuk selang-seling, atau kartu geser. */
export function Couple({ data, invitation, layout }: SectionProps<'couple'>) {
  const { t } = useLanguage();
  const invitationCouple = invitation?.content.couple;
  const groom = invitationCouple?.groom ?? data.groom;
  const bride = invitationCouple?.bride ?? data.bride;
  const carousel = layout === 'couple-carousel';
  const stacked = layout === 'couple-stacked';

  if (carousel) {
    return (
      <Section id="couple" layout="couple-carousel">
        <SectionTitle eyebrow={t('couple.eyebrow')} title={t('couple.title')} />
        <ul className="flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto pb-2">
          <li className="w-[82%] min-w-[82%] shrink-0 snap-center rounded-[calc(var(--radius)+6px)] border border-current/10 bg-[color-mix(in_oklab,var(--c-surface)_92%,transparent)] p-4">
            <PersonCard person={bride} role={t('couple.brideLabel')} align="left" />
          </li>
          <li className="w-[82%] min-w-[82%] shrink-0 snap-center rounded-[calc(var(--radius)+6px)] border border-current/10 bg-[color-mix(in_oklab,var(--c-surface)_92%,transparent)] p-4">
            <PersonCard person={groom} role={t('couple.groomLabel')} align="left" />
          </li>
        </ul>
        <OrnamentDivider className="mt-6 opacity-50" />
      </Section>
    );
  }

  return (
    <Section id="couple" data-layout={stacked ? 'couple-stacked' : 'couple-side'}>
      <SectionTitle eyebrow={t('couple.eyebrow')} title={t('couple.title')} />
      {stacked ? (
        <div className="space-y-8">
          <Reveal delay={0.05} y={18}>
            <div className="max-w-[85%]">
              <PersonCard person={bride} role={t('couple.brideLabel')} align="left" />
            </div>
          </Reveal>
          <Reveal delay={0.15} y={18}>
            <div className="ml-auto max-w-[85%]">
              <PersonCard person={groom} role={t('couple.groomLabel')} align="right" />
            </div>
          </Reveal>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          <Reveal delay={0.05} y={18}>
            <PersonCard person={bride} role={t('couple.brideLabel')} align="left" />
          </Reveal>
          <Reveal delay={0.15} y={18}>
            <PersonCard person={groom} role={t('couple.groomLabel')} align="right" />
          </Reveal>
        </div>
      )}
      <OrnamentDivider className="mt-8 opacity-50" />
    </Section>
  );
}
