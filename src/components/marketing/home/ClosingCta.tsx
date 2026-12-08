import { TrackedLink } from '@/components/analytics/TrackedLink';
import { CLOSING } from '@/lib/marketing/copy';
import { DESIGN_CUSTOM_WA } from '@/lib/contact';
import { Reveal } from '@/components/marketing/Reveal';

/** CTA penutup beranda (docs/14 §2.14). */
export function ClosingCta() {
  return (
    <section aria-labelledby="closing-title" className="px-4 py-10 sm:px-6">
      <Reveal className="mx-auto w-full max-w-5xl">
        <div className="marketing-ornament relative overflow-hidden rounded-[32px] border border-black/5 bg-white p-6 text-center sm:p-10">
          <h2
            id="closing-title"
            className="font-display mx-auto max-w-xl text-2xl leading-tight text-balance sm:text-3xl"
          >
            {CLOSING.title} <span className="font-script text-primary">{CLOSING.titleAccent}</span>
          </h2>
          <p className="text-muted mx-auto mt-2 max-w-md text-sm">{CLOSING.lead}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <TrackedLink
              event="create_invitation_click"
              eventProps={{ from: 'closing-cta' }}
              href="/configuration/new"
              data-testid="closing-cta"
              className="rounded-2xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-5 py-3 text-sm font-semibold text-white"
            >
              {CLOSING.cta}
            </TrackedLink>
            <a
              href={DESIGN_CUSTOM_WA}
              target="_blank"
              rel="noreferrer"
              className="rounded-2xl border border-black/10 bg-white px-5 py-3 text-sm font-semibold"
            >
              {CLOSING.secondary}
            </a>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
