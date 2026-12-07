'use client';

import { useEffect, useState } from 'react';
import type { SectionProps } from '@/themes/_core/contract';
import { OrnamentDivider, Photo, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';

export function Story({ data }: SectionProps<'story'>) {
  if (data.length === 0) return null;

  return (
    <Section id="story">
      <SectionTitle eyebrow="Cerita Kami" title="Perjalanan menuju hari ini" />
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
                  alt={item.title || 'Foto kenangan'}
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

export function Gallery({ data }: SectionProps<'gallery'>) {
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

  return (
    <Section id="gallery">
      <SectionTitle eyebrow="Galeri" title="Momen yang kami simpan" />
      <div className="grid grid-cols-2 gap-2.5">
        {data.map((item, index) => (
          <Reveal key={`${item.url}-${index}`} delay={index * 0.04} y={14}>
            <button
              type="button"
              onClick={() => setActiveIndex(index)}
              className="block w-full rounded-[calc(var(--radius)-6px)] focus-visible:ring-2 focus-visible:ring-current/40 focus-visible:outline-none"
              aria-label={`Perbesar foto ${index + 1}`}
            >
              <Photo
                src={item.url}
                alt={item.alt || `Foto ${index + 1}`}
                aspect="aspect-square"
                rounded="rounded-[calc(var(--radius)-6px)]"
              />
            </button>
          </Reveal>
        ))}
      </div>

      {active ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Foto galeri"
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/85 p-4"
          onClick={() => setActiveIndex(null)}
        >
          <div className="w-full max-w-[460px]" onClick={(event) => event.stopPropagation()}>
            <Photo src={active.url} alt={active.alt || 'Foto galeri'} aspect="aspect-[3/4]" />
            <div className="mt-3 flex justify-between text-xs text-white/80">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((i) => (i === null ? null : (i - 1 + data.length) % data.length))
                }
              >
                ‹ Sebelumnya
              </button>
              <button type="button" onClick={() => setActiveIndex(null)}>
                Tutup
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((i) => (i === null ? null : (i + 1) % data.length))}
              >
                Berikutnya ›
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
  const [loaded, setLoaded] = useState(false);
  const src = embedUrl(data.url, data.provider);
  if (!src) return null;

  return (
    <Section id="video">
      <SectionTitle eyebrow="Video" title={data.title || 'Kisah kami dalam gambar'} />
      <div className="overflow-hidden rounded-[var(--radius)] border border-current/10">
        {loaded ? (
          <div className="aspect-video">
            <iframe
              src={src}
              title={data.title || 'Video undangan'}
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
            <span className="text-xs font-semibold tracking-[0.2em] uppercase">Putar video</span>
          </button>
        )}
      </div>
    </Section>
  );
}

export function Livestream({ data }: SectionProps<'livestream'>) {
  if (!data.url) return null;

  return (
    <Section id="livestream" className="text-center">
      <SectionTitle eyebrow="Live Streaming" title={data.title || 'Saksikan secara langsung'} />
      <Reveal>
        {data.note ? <p className="mb-4 text-sm opacity-80">{data.note}</p> : null}
        <a
          href={data.url}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex min-h-11 items-center rounded-full px-6 text-sm font-semibold"
          style={{ backgroundColor: 'var(--c-primary)', color: 'var(--c-surface)' }}
        >
          Tonton Siaran
        </a>
        <OrnamentDivider className="mt-6 opacity-40" />
      </Reveal>
    </Section>
  );
}
