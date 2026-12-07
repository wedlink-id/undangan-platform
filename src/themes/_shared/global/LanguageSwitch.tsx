'use client';

import { cn } from '@/lib/utils';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';

/** Switch bahasa (hanya muncul untuk paket Eksklusif+ yang punya fitur bilingual). */
export function LanguageSwitch({ className }: { className?: string }) {
  const { lang, setLang, canSwitch, t } = useLanguage();
  if (!canSwitch) return null;

  return (
    <div
      role="group"
      aria-label={t('lang.label')}
      data-testid="language-switch"
      className={cn(
        'inline-flex items-center overflow-hidden rounded-full border border-current/25 text-[0.6rem] font-semibold tracking-[0.14em] uppercase',
        className,
      )}
    >
      {(['id', 'en'] as const).map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => setLang(option)}
          aria-pressed={lang === option}
          className={cn(
            'px-2.5 py-1.5 transition-colors',
            lang === option
              ? 'bg-[var(--c-primary)] text-[var(--c-surface)]'
              : 'opacity-70 hover:opacity-100',
          )}
        >
          {option.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
