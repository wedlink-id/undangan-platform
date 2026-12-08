'use client';

import { useEffect, useState } from 'react';
import type { SectionProps } from '@/themes/_core/contract';
import { galleryQuotaForPlan } from '@/lib/plans/quota';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { OrnamentDivider, Photo, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';

export function Story({ data }: SectionProps<'story'>) {
  const { t } = useLanguage();
  if (data.length === 0) return null;

  return (
    <Section id="story">
      <SectionTitle eyebrow={t('story.eyebrow')} title={t('story.title')} />
      <ol className="relative space-y-7 border-l border-current/15 pl-6">
        {data.map((item, index) => (
          <li key={`${item.title}-${index}`} className="relative">
            <span
              aria-hidden="true"
              className="absolute top-1.5 -left-[1.72rem] size-2.5 rounded-full"
              style={{ backgroundColor: 'var(--c-primary)' }}
            />
            <Reveal delay={index * 0.05} y={16}>
              <p className="text-[0.65rem] tracking-[0.24em] uppercase opacity-65">{item.date}</p>
              <h3 className="font-display mt-1 text-lg">{item.title}</h3>
              <p className="mt-1 text-sm leading-relaxed opacity-80">{item.text}</p>
              {item.photo ? (
                <Photo
                  src={item.photo}
                  alt={item.title || t('story.photoAlt')}
                  aspect="aspect-[16/10]"
                  className="mt-3"
                />
              ) : null}
            </Reveal>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function Gallery({ data, invitation, isPreview, layout }: SectionProps<'gallery'>) {
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const active = activeIndex === null ? null : data[activeIndex];

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveIndex(null);
      if (event.key === 'ArrowRight')
        setActiveIndex((i) => (i === null ? null : (i + 1) % data.length));
      if (event.key === 'ArrowLeft')
        setActiveIndex((i) => (i === null ? null : (i - 1 + data.length) % data.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, data.length]);

  if (data.length === 0) return null;
  const quota = galleryQuotaForPlan(invitation?.plan ?? 'basic');
  const preset = layout ?? 'gallery-grid';
  const masonry = preset === 'gallery-masonry';
  const carousel = preset === 'gallery-carousel';
  const filmstrip = preset === 'gallery-filmstrip';

  const renderItem = (item: (typeof data)[number], index: number) => (
    <Reveal
      key={`${item.url}-${index}`}
      delay={index * 0.04}
      y={14}
      className={
        masonry
          ? 'mb-2.5 break-inside-avoid'
          : carousel
            ? 'min-w-[78%] shrink-0 snap-center'
            : filmstrip
              ? 'min-w-[58%] shrink-0 snap-center'
              : undefined
      }
    >
      <button
        type="button"
        onClick={() => setActiveIndex(index)}
        className="block w-full rounded-[calc(var(--radius)-6px)] focus-visible:ring-2 focus-visible:ring-current/40 focus-visible:outline-none"
        aria-label={t('gallery.zoom', { n: index + 1 })}
      >
        <Photo
          src={item.url}
          alt={item.alt || t('gallery.eyebrow')}
          aspect={
            masonry
              ? index % 3 === 0
                ? 'aspect-[3/4]'
                : index % 3 === 1
                  ? 'aspect-square'
                  : 'aspect-[4/5]'
              : carousel || filmstrip
                ? 'aspect-[4/5]'
                : 'aspect-square'
          }
          rounded="rounded-[calc(var(--radius)-6px)]"
        />
      </button>
    </Reveal>
  );

  return (
    <Section id="gallery" data-layout={preset}>
      <SectionTitle eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} />
      {isPreview ? (
        <p className="mb-3 text-[0.7rem] tracking-wide opacity-65" data-testid="gallery-quota">
          {t('gallery.quotaHint', { count: data.length, limit: quota })}
        </p>
      ) : null}
      <div
        className={
          masonry
            ? 'columns-2 gap-2.5'
            : carousel
              ? 'flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-2'
              : filmstrip
                ? 'relative flex snap-x snap-mandatory gap-4 overflow-x-auto border-y-4 border-double border-current/25 bg-[color-mix(in_oklab,var(--c-text)_8%,transparent)] px-3 py-3'
                : 'grid grid-cols-2 gap-2.5'
        }
      >
        {filmstrip
          ? Array.from({ length: 8 }).map((_, index) => (
              <span
                key={`sprocket-${index}`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 h-1.5 bg-[repeating-linear-gradient(90deg,var(--c-bg)_0_6px,transparent_6px_14px)] opacity-70"
                style={index === 0 ? { top: 2 } : { bottom: 2 }}
              />
            ))
          : null}
        {data.map(renderItem)}
      </div>

      {active ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('gallery.title')}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/85 p-4"
          onClick={() => setActiveIndex(null)}
        >
          <div className="w-full max-w-[460px]" onClick={(event) => event.stopPropagation()}>
            <Photo
              src={active.url}
              alt={active.alt || t('gallery.eyebrow')}
              aspect="aspect-[3/4]"
            />
            <div className="mt-3 flex justify-between text-xs text-white/80">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((i) => (i === null ? null : (i - 1 + data.length) % data.length))
                }
              >
                ‹ {t('common.prev')}
              </button>
              <button type="button" onClick={() => setActiveIndex(null)}>
                {t('common.close')}
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((i) => (i === null ? null : (i + 1) % data.length))}
              >
                {t('common.next')} ›
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </Section>
  );
}

function embedUrl(url: string, provider: 'youtube' | 'vimeo' | 'file'): string | null {
  if (!url) return null;
  if (provider === 'file') return url;
  const youtubeId = /(?:youtu\.be\/|v=)([A-Za-z0-9_-]{6,})/.exec(url)?.[1];
  if (provider === 'youtube' && youtubeId) return `https://www.youtube.com/embed/${youtubeId}`;
  const vimeoId = /vimeo\.com\/(\d+)/.exec(url)?.[1];
  if (provider === 'vimeo' && vimeoId) return `https://player.vimeo.com/video/${vimeoId}`;
  return null;
}

export function Video({ data }: SectionProps<'video'>) {
  const { t } = useLanguage();
  const [loaded, setLoaded] = useState(false);
  const src = embedUrl(data.url, data.provider);
  if (!src) return null;

  return (
    <Section id="video">
      <SectionTitle eyebrow={t('video.eyebrow')} title={data.title || t('video.titleFallback')} />
      <div className="overflow-hidden rounded-[var(--radius)] border border-current/10">
        {loaded ? (
          <div className="aspect-video">
            <iframe
              src={src}
              title={data.title || t('video.titleFallback')}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setLoaded(true)}
            className="grid aspect-video w-full place-items-center bg-[linear-gradient(135deg,color-mix(in_oklab,var(--c-primary)_22%,var(--c-bg)),color-mix(in_oklab,var(--c-accent)_18%,var(--c-bg)))]"
          >
            <span className="text-xs font-semibold tracking-[0.2em] uppercase">
              {t('video.play')}
            </span>
          </button>
        )}
      </div>
    </Section>
  );
}

export function Livestream({ data }: SectionProps<'livestream'>) {
  const { t } = useLanguage();
  if (!data.url) return null;

  return (
    <Section id="livestream" className="text-center">
      <SectionTitle
        eyebrow={t('livestream.eyebrow')}
        title={data.title || t('livestream.titleFallback')}
      />
      <Reveal>
        {data.note ? <p className="mb-4 text-sm opacity-80">{data.note}</p> : null}
        <a
          href={data.url}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex min-h-11 items-center rounded-full px-6 text-sm font-semibold"
          style={{ backgroundColor: 'var(--c-primary)', color: 'var(--c-surface)' }}
        >
          {t('livestream.watch')}
        </a>
        <OrnamentDivider className="mt-6 opacity-40" />
      </Reveal>
    </Section>
  );
}
