'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { getTranslator, type Translator } from '@/lib/i18n';
import type { Lang } from '@/types/dto';

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  canSwitch: boolean;
  t: Translator;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  lang,
  setLang,
  canSwitch,
  children,
}: {
  lang: Lang;
  setLang: (lang: Lang) => void;
  canSwitch: boolean;
  children: ReactNode;
}) {
  const value = useMemo<LanguageContextValue>(
    () => ({ lang, setLang, canSwitch, t: getTranslator(lang) }),
    [lang, setLang, canSwitch],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    // Fallback aman bila section dirender di luar provider (mis. test unit).
    return {
      lang: 'id',
      setLang: () => undefined,
      canSwitch: false,
      t: getTranslator('id'),
    };
  }
  return context;
}
