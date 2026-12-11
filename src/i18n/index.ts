import { getCountryByCode, type Region } from '../data/countries';
import type { LocaleCode, LocaleOption, TranslationDictionary } from './types';
import {
  EN_TRANSLATIONS,
  ES_TRANSLATIONS,
  FR_TRANSLATIONS,
  PT_TRANSLATIONS,
} from './locales/pt_en_es_fr';
import {
  DE_TRANSLATIONS,
  ID_TRANSLATIONS,
  IT_TRANSLATIONS,
  JA_TRANSLATIONS,
} from './locales/de_it_ja_id';

export type {
  CornerTranslation,
  DaytonaPhotoTranslation,
  LocaleCode,
  LocaleOption,
  TranslationDictionary,
  ValidationMessages,
} from './types';

export const DEFAULT_LOCALE: LocaleCode = 'pt';
export const LOCALE_STORAGE_KEY = 'major_nations_locale';

export const SUPPORTED_LOCALES: readonly LocaleOption[] = [
  {
    code: 'pt',
    shortLabel: 'PT',
    nativeName: 'Português',
    regionHint: 'BR · PT',
    htmlLang: 'pt-BR',
  },
  {
    code: 'en',
    shortLabel: 'EN',
    nativeName: 'English',
    regionHint: 'US · UK · INT',
    htmlLang: 'en',
  },
  {
    code: 'es',
    shortLabel: 'ES',
    nativeName: 'Español',
    regionHint: 'LATAM · ES',
    htmlLang: 'es',
  },
  {
    code: 'fr',
    shortLabel: 'FR',
    nativeName: 'Français',
    regionHint: 'FR',
    htmlLang: 'fr',
  },
  {
    code: 'de',
    shortLabel: 'DE',
    nativeName: 'Deutsch',
    regionHint: 'DE · CH',
    htmlLang: 'de',
  },
  {
    code: 'it',
    shortLabel: 'IT',
    nativeName: 'Italiano',
    regionHint: 'IT',
    htmlLang: 'it',
  },
  {
    code: 'ja',
    shortLabel: 'JA',
    nativeName: '日本語',
    regionHint: 'JP',
    htmlLang: 'ja',
  },
  {
    code: 'id',
    shortLabel: 'ID',
    nativeName: 'Bahasa Indonesia',
    regionHint: 'ID',
    htmlLang: 'id',
  },
] as const;

export const TRANSLATIONS: Record<LocaleCode, TranslationDictionary> = {
  pt: PT_TRANSLATIONS,
  en: EN_TRANSLATIONS,
  es: ES_TRANSLATIONS,
  fr: FR_TRANSLATIONS,
  de: DE_TRANSLATIONS,
  it: IT_TRANSLATIONS,
  ja: JA_TRANSLATIONS,
  id: ID_TRANSLATIONS,
};

export function isSupportedLocale(value: unknown): value is LocaleCode {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(TRANSLATIONS, value);
}

export function getLocaleOption(locale: LocaleCode): LocaleOption {
  return SUPPORTED_LOCALES.find((opt) => opt.code === locale) ?? SUPPORTED_LOCALES[0];
}

export function resolveInitialLocale(params?: {
  queryLang?: string | null;
  storedLang?: string | null;
}): LocaleCode {
  const query = params?.queryLang?.trim().toLowerCase().split('-')[0];
  if (isSupportedLocale(query)) return query;

  const stored = params?.storedLang?.trim().toLowerCase().split('-')[0];
  if (isSupportedLocale(stored)) return stored;

  return DEFAULT_LOCALE;
}

export function formatTemplate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    if (Object.prototype.hasOwnProperty.call(values, key)) {
      return String(values[key]);
    }
    return match;
  });
}

const displayNamesCache = new Map<LocaleCode, Intl.DisplayNames | null>();

function getRegionDisplayNames(locale: LocaleCode): Intl.DisplayNames | null {
  if (displayNamesCache.has(locale)) {
    return displayNamesCache.get(locale) ?? null;
  }
  try {
    const htmlLang = getLocaleOption(locale).htmlLang;
    const dn = new Intl.DisplayNames([htmlLang], { type: 'region' });
    displayNamesCache.set(locale, dn);
    return dn;
  } catch {
    displayNamesCache.set(locale, null);
    return null;
  }
}

export function getLocalizedCountryName(countryCode: string, locale: LocaleCode): string {
  const upper = countryCode.trim().toUpperCase();
  const fallback = getCountryByCode(upper)?.name ?? upper;
  if (locale === 'pt') {
    return fallback;
  }
  const dn = getRegionDisplayNames(locale);
  if (!dn) return fallback;
  try {
    return dn.of(upper) ?? fallback;
  } catch {
    return fallback;
  }
}

export function getLocalizedRegionName(region: Region, locale: LocaleCode): string {
  return TRANSLATIONS[locale].regions[region] ?? region;
}
