import Link from 'next/link';
import { Reveal } from '@/components/marketing/Reveal';
import { SectionHeading } from '@/components/marketing/ui';

const REVIEW_LABEL = {
  title: 'Kata mereka',
  lead: 'Ulasan dikirim sendiri oleh pemakai setelah undangan aktif, lalu diperiksa admin sebelum tayang.',
} as const;

/**
 * Testimoni beranda (docs/14 §2.11). HANYA dirender bila ada ulasan nyata yang
 * sudah lolos moderasi. Tanpa data, section ini tidak muncul sama sekali —
 * tidak ada ulasan atau nama yang dikarang.
 */
export interface TestimonialItem {
  id: string;
  name: string;
  stars: number;
  month: string;
  quote: string;
  previewHref?: string;
}

export function TestimonialsSection({ items }: { items: TestimonialItem[] }) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="testimonials-title" className="px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <Reveal>
          <SectionHeading
            id="testimonials-title"
            title={REVIEW_LABEL.title}
            lead={REVIEW_LABEL.lead}
          />
        </Reveal>
        <ul
          className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          data-testid="testimonial-grid"
        >
          {items.map((item, index) => (
            <Reveal as="li" key={item.id} delay={index * 50}>
              <article className="flex h-full flex-col rounded-[24px] border border-black/5 bg-white p-4">
                <p className="text-[#c9a24b]" aria-label={`${item.stars} dari 5 bintang`}>
                  {'★'.repeat(item.stars)}
                  <span className="text-black/15">{'★'.repeat(Math.max(0, 5 - item.stars))}</span>
                </p>
                <p className="mt-1.5 flex-1 text-[0.78rem] leading-relaxed">“{item.quote}”</p>
                <p className="text-muted mt-2 text-[0.66rem]">
                  {item.name} · {item.month}
                </p>
                {item.previewHref ? (
                  <Link
                    href={item.previewHref}
                    className="text-primary mt-1 text-[0.66rem] font-semibold underline underline-offset-4"
                  >
                    Lihat undangannya
                  </Link>
                ) : null}
              </article>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
