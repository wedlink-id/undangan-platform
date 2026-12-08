/**
 * FAQ akordeon tanpa JavaScript: memakai `<details name>` (akordeon eksklusif
 * bawaan HTML) sehingga tetap berfungsi sebelum hidrasi dan ramah keyboard.
 */
export function FaqAccordion({
  items,
  id = 'faq',
  title,
  lead,
}: {
  items: ReadonlyArray<{ question: string; answer: string }>;
  id?: string;
  title?: string;
  lead?: string;
}) {
  if (items.length === 0) return null;

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        {title ? (
          <header className="text-center">
            <h2 id={`${id}-title`} className="font-display text-2xl leading-tight sm:text-3xl">
              {title}
            </h2>
            {lead ? <p className="text-muted mt-1.5 text-sm">{lead}</p> : null}
          </header>
        ) : (
          <h2 id={`${id}-title`} className="sr-only">
            Pertanyaan umum
          </h2>
        )}

        <div className="mt-4 space-y-2" data-testid={`${id}-list`}>
          {items.map((item, index) => (
            <details
              key={item.question}
              name={id}
              data-testid={`${id}-item-${index}`}
              className="group rounded-2xl border border-black/5 bg-white px-4 py-3 open:shadow-[0_18px_40px_-34px_rgba(0,0,0,0.5)]"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold">
                {item.question}
                <span
                  aria-hidden="true"
                  className="text-muted shrink-0 text-base transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="text-muted mt-2 text-[0.78rem] leading-relaxed">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
