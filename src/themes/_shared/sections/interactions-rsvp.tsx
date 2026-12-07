'use client';

import { useActionState } from 'react';
import type { SectionProps } from '@/themes/_core/contract';
import { submitRsvpAction, type RsvpActionState } from '@/features/rsvp/actions';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { QrTicket } from '@/themes/_shared/global/QrTicket';
import { Reveal, Section, SectionTitle } from '@/themes/_shared/ui';
import { ErrorText } from '@/themes/_shared/sections/ErrorText';

const initialRsvp: RsvpActionState = { status: 'idle' };

const inputClass =
  'min-h-11 w-full rounded-xl border border-current/20 bg-[color-mix(in_oklab,var(--c-surface)_92%,transparent)] px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-current/30';

export function Rsvp({ data, invitation, guest, isPreview }: SectionProps<'rsvp'>) {
  const { t } = useLanguage();
  const [state, formAction, isPending] = useActionState(submitRsvpAction, initialRsvp);

  if (!data.enabled) {
    return (
      <Section id="rsvp" className="text-center">
        <SectionTitle eyebrow={t('rsvp.eyebrow')} title="RSVP" />
        <p className="text-sm opacity-75">{data.closedMessage || t('rsvp.closed')}</p>
      </Section>
    );
  }

  const accepted = state.status === 'success' || guest?.rsvpStatus === 'hadir';
  const showTicket = Boolean(guest && invitation && accepted);

  return (
    <Section id="rsvp">
      <SectionTitle eyebrow={t('rsvp.eyebrow')} title={t('rsvp.title')} />
      <Reveal>
        {guest && invitation ? (
          <div className="space-y-4">
            <form action={formAction} className="space-y-4" aria-label={t('rsvp.title')} noValidate>
              <input type="hidden" name="invitationId" value={invitation.id} />
              <input type="hidden" name="code" value={guest.code} />
              {/* Honeypot: tidak terlihat oleh manusia, diisi bot */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <label htmlFor="company">Company</label>
                <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
              </div>

              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{t('rsvp.attendance')}</legend>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'hadir', label: t('rsvp.present') },
                    { value: 'tidak', label: t('rsvp.absent') },
                    { value: 'ragu', label: t('rsvp.unsure') },
                  ].map((option) => (
                    <label
                      key={option.value}
                      className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-current/20 px-2 text-center text-xs font-medium has-checked:border-current has-checked:bg-[color-mix(in_oklab,var(--c-primary)_12%,transparent)]"
                    >
                      <input
                        type="radio"
                        name="status"
                        value={option.value}
                        defaultChecked={
                          option.value ===
                          (guest.rsvpStatus === 'pending' ? 'hadir' : guest.rsvpStatus)
                        }
                        className="sr-only"
                        required
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="space-y-1.5">
                <label htmlFor="pax" className="text-sm font-medium">
                  {t('rsvp.paxLabel', { max: guest.paxLimit })}
                </label>
                <input
                  id="pax"
                  name="pax"
                  type="number"
                  min={1}
                  max={guest.paxLimit}
                  defaultValue={guest.rsvpPax ?? 1}
                  aria-describedby="pax-hint"
                  className={inputClass}
                />
                <p id="pax-hint" className="text-[0.7rem] opacity-70">
                  {t('rsvp.paxHint')}
                </p>
              </div>

              {data.askMeal && data.mealOptions.length > 0 ? (
                <div className="space-y-1.5">
                  <label htmlFor="meal" className="text-sm font-medium">
                    {t('rsvp.mealLabel')}
                  </label>
                  <select
                    id="meal"
                    name="meal"
                    className={inputClass}
                    defaultValue={data.mealOptions[0]}
                  >
                    {data.mealOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {data.askNote ? (
                <div className="space-y-1.5">
                  <label htmlFor="note" className="text-sm font-medium">
                    {t('rsvp.noteLabel')}{' '}
                    <span className="opacity-60">({t('common.optional')})</span>
                  </label>
                  <textarea id="note" name="note" rows={3} maxLength={500} className={inputClass} />
                </div>
              ) : null}

              <button
                type="submit"
                disabled={isPreview || isPending}
                data-testid="rsvp-submit"
                className="min-h-11 w-full rounded-full text-sm font-semibold disabled:opacity-60"
                style={{ backgroundColor: 'var(--c-primary)', color: 'var(--c-surface)' }}
              >
                {isPending ? t('rsvp.sending') : t('rsvp.submit')}
              </button>

              {isPreview ? (
                <p className="text-xs opacity-70">{t('common.previewNoteRsvp')}</p>
              ) : null}
              {state.status === 'success' ? (
                <p role="status" data-testid="rsvp-success" className="text-sm font-medium">
                  {t('rsvp.success')}
                </p>
              ) : null}
              {state.status === 'error' ? (
                <ErrorText state={state} scope="rsvp" testId="rsvp-error" />
              ) : null}
            </form>

            {showTicket ? (
              <QrTicket
                value={`UD|${invitation.id}|${guest.code}`}
                guestName={guest.name}
                code={guest.code}
              />
            ) : null}
          </div>
        ) : (
          <p className="rounded-[var(--radius)] border border-dashed border-current/25 p-5 text-sm opacity-80">
            {t('rsvp.personalOnly')}
          </p>
        )}
      </Reveal>
    </Section>
  );
}
