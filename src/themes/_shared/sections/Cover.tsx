'use client';

import type { SectionProps } from '@/themes/_core/contract';
import { formatEventDate } from '@/lib/date';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';
import { Ornament } from '@/themes/_core/motion/Ornament';
import { LanguageSwitch } from '@/themes/_shared/global/LanguageSwitch';
import { Section } from '@/themes/_shared/ui';

/**
 * Cover generik: dipakai tema yang tidak menyediakan cover sendiri.
 * Tombol "Buka Undangan" memanggil `coverActions.onOpen` (mulai musik + animasi
 * + kunci scroll dikelola ThemeRenderer).
 */
export function Cover({ data, invitation, guest, tokens, coverActions }: SectionProps<'cover'>) {
  const { t } = useLanguage();
  const couple = invitation?.content.couple;
  const mainEvent = invitation?.content.events[0];
  const guestName = coverActions?.guestName || guest?.name || t('cover.dear');
  const salutation = coverActions?.guestSalutation || guest?.salutation || 'Bapak/Ibu/Saudara/i';

  return (
    <Section
      id="cover"
      testId="cover"
      className="flex min-h-dvh flex-col items-center justify-center gap-6 text-center"
    >
      <div className="absolute top-4 right-4 z-20">
        <LanguageSwitch />
      </div>

      <Ornament
        preset="flourish"
        className="absolute inset-x-0 top-6 mx-auto h-24 w-24 opacity-30"
        color={tokens.colors.accent}
      />

      <p className="text-[0.7rem] tracking-[0.32em] uppercase opacity-80">
        {data.label || t('cover.invitationOf')}
      </p>

      <div className="space-y-1">
        <p className="font-display text-4xl leading-tight">
          {couple?.bride.name || t('couple.brideLabel')}
          <span className="mx-2 opacity-60">&amp;</span>
          {couple?.groom.name || t('couple.groomLabel')}
        </p>
        {mainEvent ? (
          <p className="text-xs tracking-[0.18em] uppercase opacity-70">
            {formatEventDate(mainEvent)}
          </p>
        ) : null}
      </div>

      <div className="mt-2 space-y-1 text-sm">
        <p className="opacity-70">{t('cover.dear')}</p>
        <p className="text-base font-semibold">{guestName}</p>
        <p className="text-xs opacity-70">
          {salutation} · {t('cover.atPlace')}
        </p>
      </div>

      <button
        type="button"
        data-testid="open-invitation"
        onClick={coverActions?.onOpen}
        disabled={coverActions?.isOpened}
        className="mt-2 min-h-11 rounded-full px-8 py-3 text-sm font-semibold tracking-wide shadow-lg transition-transform focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none motion-safe:hover:scale-[1.02]"
        style={{ backgroundColor: 'var(--c-primary)', color: 'var(--c-surface)' }}
      >
        {t('cover.open')}
      </button>

      <p className="text-[0.65rem] opacity-60">
        {invitation?.content.rsvp.enabled ? t('cover.confirmHint') : t('cover.hint')}
      </p>
    </Section>
  );
}
