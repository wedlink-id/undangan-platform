'use client';

import { useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import type { SectionProps } from '@/themes/_core/contract';
import { countdownParts, eventStartDate, formatEventDate, formatEventTime } from '@/lib/date';
import { buildGoogleCalendarUrl, buildIcs, icsFileName } from '@/lib/ics/build';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { OrnamentDivider, Reveal, Section, SectionTitle } from '@/themes/_shared/ui';

function CountdownBox({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex min-w-14 flex-col items-center gap-1">
      <span className="font-display text-2xl tabular-nums sm:text-3xl">
        {String(value).padStart(2, '0')}
      </span>
      <span className="text-[0.6rem] tracking-[0.2em] uppercase opacity-65">{label}</span>
    </div>
  );
}

export function Countdown({ data, invitation }: SectionProps<'countdown'>) {
  const { t } = useLanguage();
  const events = invitation?.content.events ?? [];
  const targetEvent = events.find((event) => event.key === data.eventKey) ?? events[0];
  const target = useMemo(() => (targetEvent ? eventStartDate(targetEvent) : null), [targetEvent]);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!targetEvent) return null;
  const parts = countdownParts(target, now ?? target ?? new Date());

  return (
    <Section id="countdown" className="text-center">
      <Reveal>
        <p className="text-[0.65rem] tracking-[0.3em] uppercase opacity-70">
          {data.label || t('countdown.label')}
        </p>
        <p className="mt-1 text-sm font-medium">{formatEventDate(targetEvent)}</p>

        {now && parts.finished ? (
          <p className="font-display mt-5 text-lg">{data.expiredText || t('countdown.finished')}</p>
        ) : (
          <div
            className="mt-5 flex items-start justify-center gap-2 sm:gap-4"
            data-testid="countdown"
            role="timer"
            aria-live="off"
          >
            <CountdownBox label={t('countdown.days')} value={parts.days} />
            <span className="opacity-30">·</span>
            <CountdownBox label={t('countdown.hours')} value={parts.hours} />
            <span className="opacity-30">·</span>
            <CountdownBox label={t('countdown.minutes')} value={parts.minutes} />
            <span className="opacity-30">·</span>
            <CountdownBox label={t('countdown.seconds')} value={parts.seconds} />
          </div>
        )}
      </Reveal>
    </Section>
  );
}

function downloadIcs(title: string, ics: string) {
  if (!ics) return;
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = icsFileName(title);
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function Events({ data, layout }: SectionProps<'events'>) {
  const { t } = useLanguage();
  if (data.length === 0) return null;
  const timeline = layout === 'events-timeline';
  const numbered = layout === 'events-numbered';

  return (
    <Section
      id="events"
      layout={numbered ? 'events-numbered' : timeline ? 'events-timeline' : 'events-cards'}
    >
      <SectionTitle eyebrow={t('events.eyebrow')} title={t('events.title')} />
      <ul
        className={cn(
          'space-y-4',
          timeline && 'relative space-y-6 pl-6',
          numbered && 'space-y-0 divide-y divide-current/10',
        )}
      >
        {timeline ? (
          <span
            aria-hidden="true"
            className="absolute inset-y-2 left-2 w-px bg-[var(--c-accent)]/50"
          />
        ) : null}
        {data.map((event, index) => {
          const calendarInput = {
            uid: `${event.key}-${event.date}`,
            title: event.title || t('events.eyebrow'),
            timing: { date: event.date, start: event.start, end: event.end, tz: event.tz },
            venue: event.venue,
            address: event.address,
          };
          const ics = buildIcs(calendarInput);
          const googleUrl = buildGoogleCalendarUrl(calendarInput);

          return (
            <li
              key={`${event.key}-${index}`}
              className={cn(timeline && 'relative', numbered && 'flex gap-4 py-5 first:pt-1')}
            >
              {numbered ? (
                <span
                  aria-hidden="true"
                  className="font-display text-xl leading-none tabular-nums opacity-30"
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
              ) : null}
              {timeline ? (
                <span
                  aria-hidden="true"
                  className="absolute top-2 -left-[1.15rem] size-2.5 rounded-full border border-[var(--c-bg)] bg-[var(--c-accent)]"
                />
              ) : null}
              <Reveal
                delay={index * 0.06}
                y={18}
                className={numbered ? 'min-w-0 flex-1' : undefined}
              >
                <article
                  className={cn(
                    'border border-current/10 bg-[color-mix(in_oklab,var(--c-surface)_92%,transparent)] p-5',
                    timeline
                      ? 'rounded-[var(--radius)] border-l-2 border-l-[var(--c-accent)]'
                      : 'rounded-[var(--radius)]',
                    numbered && 'border-0 bg-transparent p-0',
                  )}
                >
                  <h3 className="font-display text-lg">{event.title}</h3>
                  <p className="mt-1 text-sm font-medium">{formatEventDate(event)}</p>
                  <p className="text-xs opacity-75">
                    {formatEventTime(event, t('events.untilFinished'))}
                  </p>
                  <p className="mt-3 text-sm">{event.venue}</p>
                  <p className="text-xs leading-relaxed opacity-70">{event.address}</p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => downloadIcs(event.title, ics)}
                      className="min-h-11 rounded-full border border-current/25 px-3 text-xs font-medium"
                    >
                      {t('events.saveIcs')}
                    </button>
                    {googleUrl ? (
                      <a
                        href={googleUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex min-h-11 items-center rounded-full border border-current/25 px-3 text-xs font-medium"
                      >
                        {t('events.googleCalendar')}
                      </a>
                    ) : null}
                    {event.mapUrl ? (
                      <a
                        href={event.mapUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex min-h-11 items-center rounded-full px-3 text-xs font-semibold"
                        style={{ backgroundColor: 'var(--c-primary)', color: 'var(--c-surface)' }}
                      >
                        {t('events.directions')}
                      </a>
                    ) : null}
                  </div>
                </article>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

export function Location({ data }: SectionProps<'location'>) {
  const { t } = useLanguage();
  if (!data.venue && !data.address) return null;

  const directions =
    data.lat !== null && data.lng !== null
      ? `https://www.google.com/maps/dir/?api=1&destination=${data.lat},${data.lng}`
      : data.address
        ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(data.address)}`
        : '';

  return (
    <Section id="location">
      <SectionTitle
        eyebrow={t('location.eyebrow')}
        title={data.venue || t('location.mapPlaceholder')}
      />
      <Reveal>
        <div className="overflow-hidden rounded-[var(--radius)] border border-current/10 bg-[color-mix(in_oklab,var(--c-surface)_94%,transparent)]">
          <div className="grid h-40 place-items-center bg-[linear-gradient(135deg,color-mix(in_oklab,var(--c-accent)_18%,var(--c-bg)),color-mix(in_oklab,var(--c-primary)_14%,var(--c-bg)))]">
            <span className="text-xs tracking-[0.2em] uppercase opacity-70">
              {t('location.mapPlaceholder')}
            </span>
          </div>
          <div className="space-y-2 p-5">
            <p className="text-sm">{data.address}</p>
            {data.note ? <p className="text-xs opacity-75">{data.note}</p> : null}
            {data.parkingNote ? <p className="text-xs opacity-75">{data.parkingNote}</p> : null}
            {directions ? (
              <a
                href={directions}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-1 inline-flex min-h-11 items-center rounded-full px-4 text-xs font-semibold"
                style={{ backgroundColor: 'var(--c-primary)', color: 'var(--c-surface)' }}
              >
                {t('location.directions')}
              </a>
            ) : null}
          </div>
        </div>
        <OrnamentDivider className="mt-6 opacity-40" />
      </Reveal>
    </Section>
  );
}
