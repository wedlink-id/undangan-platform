'use client';

import type { TranslationKey } from '@/lib/i18n';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';

const CODE_KEYS: Record<string, { rsvp: TranslationKey; wish: TranslationKey }> = {
  rate_limited: { rsvp: 'rsvp.rateLimited', wish: 'wishes.rateLimited' },
  pax_exceeded: { rsvp: 'rsvp.paxExceeded', wish: 'rsvp.genericError' },
  guest_not_found: { rsvp: 'rsvp.guestNotFound', wish: 'rsvp.guestNotFound' },
  blocked_word: { rsvp: 'rsvp.invalid', wish: 'wishes.blockedWord' },
  invalid: { rsvp: 'rsvp.invalid', wish: 'wishes.invalid' },
  forbidden: { rsvp: 'rsvp.genericError', wish: 'wishes.genericError' },
  unknown: { rsvp: 'rsvp.genericError', wish: 'wishes.genericError' },
};

/** Pesan error server action → teks ID/EN (fallback ke pesan server). */
export function ErrorText({
  state,
  scope,
  testId,
}: {
  state: { code?: string; message?: string };
  scope: 'rsvp' | 'wish';
  testId?: string;
}) {
  const { t } = useLanguage();
  const key = state.code ? CODE_KEYS[state.code]?.[scope] : undefined;
  const text = key
    ? t(key)
    : (state.message ?? t(scope === 'rsvp' ? 'rsvp.genericError' : 'wishes.genericError'));

  return (
    <p role="alert" data-testid={testId} className="text-sm font-medium text-red-600">
      {text}
    </p>
  );
}
