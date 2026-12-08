import { MARQUEE } from '@/lib/marketing/copy';
import { cn } from '@/lib/utils';

export interface MarqueeItem {
  id: string;
  label: string;
  image: string;
}

/**
 * Marquee portofolio (docs/14 §2.3). Isinya mockup tema milik platform sendiri,
 * bukan foto acara klien: foto klien hanya boleh tampil dengan izin tertulis,
 * jadi selama belum ada izin kami tidak menampilkan apa pun dari klien.
 */
export function MarqueeSection({ items }: { items: MarqueeItem[] }) {
  if (items.length === 0) return null;
  const doubled = [...items, ...items];

  return (
    <section aria-labelledby="marquee-title" className="overflow-hidden py-6">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <h2
          id="marquee-title"
          className="text-muted text-[0.62rem] font-semibold tracking-[0.22em] uppercase"
        >
          {MARQUEE.title}
        </h2>
      </div>

      <div
        className="group relative mt-3 flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
        data-testid="portfolio-marquee"
      >
        <ul className="flex w-max gap-3 pr-3 group-hover:[animation-play-state:paused] motion-safe:animate-[marquee-scroll_48s_linear_infinite]">
          {doubled.map((item, index) => (
            <li
              key={`${item.id}-${index}`}
              aria-hidden={index >= items.length ? true : undefined}
              className="relative h-24 w-36 shrink-0 overflow-hidden rounded-2xl border border-black/5 bg-white sm:h-28 sm:w-44"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- marquee berisi 20+ thumbnail; next/image mahal di sini */}
              <img
                src={item.image}
                alt={index >= items.length ? '' : `Mockup tema ${item.label}`}
                loading="lazy"
                decoding="async"
                className="size-full object-cover"
              />
              <span className="absolute inset-x-1 bottom-1 truncate rounded-full bg-white/85 px-2 py-0.5 text-[0.6rem] font-medium">
                {item.label}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className={cn('text-muted mx-auto mt-2 w-full max-w-6xl px-4 text-[0.65rem] sm:px-6')}>
        {MARQUEE.note}
      </p>
    </section>
  );
}
