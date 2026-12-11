import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  TRANSLATIONS,
  getLocaleOption,
  resolveInitialLocale,
  type LocaleCode,
  type LocaleOption,
  type TranslationDictionary,
} from './index';

interface I18nContextValue {
  locale: LocaleCode;
  localeOption: LocaleOption;
  setLocale: (next: LocaleCode) => void;
  t: TranslationDictionary;
}

const I18nContext = createContext<I18nContextValue>({
  locale: DEFAULT_LOCALE,
  localeOption: getLocaleOption(DEFAULT_LOCALE),
  setLocale: () => {},
  t: TRANSLATIONS[DEFAULT_LOCALE],
});

function readBrowserInitialLocale(): LocaleCode {
  if (typeof window === 'undefined') return DEFAULT_LOCALE;
  let queryLang: string | null = null;
  let storedLang: string | null = null;
  try {
    queryLang = new URLSearchParams(window.location.search).get('lang');
  } catch {
    queryLang = null;
  }
  try {
    storedLang = window.localStorage.getItem(LOCALE_STORAGE_KEY);
  } catch {
    storedLang = null;
  }
  return resolveInitialLocale({ queryLang, storedLang });
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>(readBrowserInitialLocale);

  const setLocale = useCallback((next: LocaleCode) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const localeOption = useMemo(() => getLocaleOption(locale), [locale]);
  const t = TRANSLATIONS[locale];

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = localeOption.htmlLang;
    document.title = t.meta.pageTitle;
  }, [localeOption.htmlLang, t.meta.pageTitle]);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      localeOption,
      setLocale,
      t,
    }),
    [locale, localeOption, setLocale, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
