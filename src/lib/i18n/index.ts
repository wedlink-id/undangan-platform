import enJson from '@/lib/i18n/en.json';
import idJson from '@/lib/i18n/id.json';
import type { Lang } from '@/types/dto';

type Dict = { [key: string]: string | Dict };

type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? P extends ''
      ? K
      : `${P}.${K}`
    : Leaves<Extract<T[K], Dict>, P extends '' ? K : `${P}.${K}`>;
}[keyof T & string];

export type TranslationKey = Leaves<typeof idJson>;

function flatten(input: Dict, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(input)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      result[path] = value;
    } else {
      Object.assign(result, flatten(value, path));
    }
  }
  return result;
}

const DICTS: Record<Lang, Record<string, string>> = {
  id: flatten(idJson as Dict),
  en: flatten(enJson as Dict),
};

export const SUPPORTED_LANGS: readonly Lang[] = ['id', 'en'];
export const TRANSLATION_KEYS = Object.keys(DICTS.id) as TranslationKey[];

export interface TranslateVars {
  [name: string]: string | number;
}

export type Translator = (key: TranslationKey, vars?: TranslateVars) => string;

function interpolate(template: string, vars?: TranslateVars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

/**
 * Translator sederhana tanpa library (bundle kecil). Fallback ke bahasa
 * Indonesia bila kunci tidak ada di bahasa target.
 */
export function getTranslator(lang: Lang): Translator {
  const primary = DICTS[lang] ?? DICTS.id;
  return (key, vars) => {
    const value = primary[key] ?? DICTS.id[key] ?? key;
    return interpolate(value, vars);
  };
}

/** Kunci yang tersedia di semua bahasa (dipakai test paritas). */
export function dictionaryKeys(lang: Lang): string[] {
  return Object.keys(DICTS[lang]).sort();
}
