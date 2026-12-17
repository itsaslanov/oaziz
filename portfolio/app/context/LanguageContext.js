'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  LOCALE_STORAGE_KEY,
  readPreference,
  writePreference,
} from '@/app/utils/preferenceStorage';

const LanguageContext = createContext();
const SUPPORTED_LOCALES = ['ko', 'en'];

// How long the page fades out before the language actually changes.
// Keep in sync with `.lang-swap[data-lang-state="out"]` in globals.css.
export const LANGUAGE_FADE_OUT_MS = 200;

export function LanguageProvider({ children }) {
  const [locale, setLocale] = useState(null);
  // The language the user just picked, while the page is fading out.
  const [pendingLocale, setPendingLocale] = useState(null);
  const switchTimerRef = useRef(0);

  useEffect(() => {
    // Only persist a language the visitor actually picked (see setLanguage).
    // Until then we fall back to Korean without writing to storage.
    const saved = readPreference(LOCALE_STORAGE_KEY, 'ko');
    setLocale(SUPPORTED_LOCALES.includes(saved) ? saved : 'ko');
  }, []);

  useEffect(() => () => clearTimeout(switchTimerRef.current), []);

  // Fade the page out first, then switch. The page fades back in once the
  // new language's data has loaded (see PortfolioDataContext).
  const setLanguage = useCallback(
    (lang) => {
      const target = pendingLocale ?? locale;
      if (lang === target) return;

      clearTimeout(switchTimerRef.current);

      // Clicked back to the current language mid-fade: just cancel.
      if (lang === locale) {
        setPendingLocale(null);
        return;
      }

      setPendingLocale(lang);
      switchTimerRef.current = setTimeout(() => {
        setLocale(lang);
        writePreference(LOCALE_STORAGE_KEY, lang);
        setPendingLocale(null);
      }, LANGUAGE_FADE_OUT_MS);
    },
    [locale, pendingLocale]
  );

  const toggleLanguage = () => {
    setLanguage((pendingLocale ?? locale) === 'ko' ? 'en' : 'ko');
  };

  if (!locale) return null;

  return (
    <LanguageContext.Provider
      value={{
        locale,
        // The language being switched to (or the current one): use this for
        // the toggle's active state so it responds immediately.
        selectedLocale: pendingLocale ?? locale,
        isSwitching: pendingLocale !== null,
        toggleLanguage,
        setLanguage,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
