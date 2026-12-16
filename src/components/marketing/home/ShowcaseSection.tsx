// Mockup tema sudah berupa WebP berukuran pas: lewati optimizer Next agar
// tidak ada permintaan gambar yang menggantung (lihat next.config.ts).
import Image from 'next/image';
import Link from 'next/link';
import { SHOWCASE } from '@/lib/marketing/copy';
import { Reveal } from '@/components/marketing/Reveal';
import { SectionHeading } from '@/components/marketing/ui';

export interface ShowcaseItem {
  slug: string;
  name: string;
  description: string;
  image: string;
  variant: string;
}

/**
 * Slider undangan (docs/14 §2.4). Semua kartu adalah demo resmi platform ini,
 * ditandai "Contoh undangan" — bukan mengklaim sebagai undangan klien.
 * Tombol membuka pratinjau di tab baru.
 */
export function ShowcaseSection({ items }: { items: ShowcaseItem[] }) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="showcase-title" className="px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <Reveal>
          <SectionHeading
            id="showcase-title"
            eyebrow={SHOWCASE.badge}
            title={SHOWCASE.title}
            lead={SHOWCASE.lead}
          />
        </Reveal>

        <ul
          className="mt-4 flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto pb-2"
          aria-label={SHOWCASE.title}
          data-testid="showcase-slider"
        >
          {items.map((item) => (
            <li
              key={item.slug}
              className="w-[16rem] min-w-[16rem] shrink-0 snap-start sm:w-[18rem] sm:min-w-[18rem]"
            >
              <article className="flex h-full flex-col overflow-hidden rounded-[22px] border border-black/5 bg-white shadow-[0_18px_44px_-34px_rgba(0,0,0,0.55)]">
                <div className="relative aspect-[4/5] bg-[#f5f2f1]">
                  <Image
                    src={item.image}
                    alt={`Pratinjau tema ${item.name}`}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 256px, 288px"
                    loading="lazy"
                    className="object-cover"
                  />
                  <span className="absolute top-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[0.55rem] font-semibold tracking-wide text-white uppercase">
                    {SHOWCASE.badge}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-1 p-3">
                  <p className="font-display text-sm leading-tight">{item.name}</p>
                  <p className="text-muted text-[0.62rem]">{item.variant}</p>
                  <a
                    href={`/design/coba/${item.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    data-testid={`showcase-open-${item.slug}`}
                    className="mt-auto inline-flex min-h-11 items-center justify-center rounded-xl bg-black px-2.5 text-center text-[0.68rem] font-semibold text-white"
                  >
                    {SHOWCASE.open}
                  </a>
                </div>
              </article>
            </li>
          ))}
        </ul>

        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-muted text-[0.65rem]">{SHOWCASE.hint}</p>
          <Link
            href="/design"
            className="text-primary text-xs font-semibold underline underline-offset-4"
          >
            Semua desain →
          </Link>
        </div>
      </div>
    </section>
  );
}
