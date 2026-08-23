"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_OPTIONS,
  LOCALE_STORAGE_KEY,
  normalizeLocale,
  type Locale,
} from "@/lib/i18n/config";
import { translate } from "@/lib/i18n/dictionaries";

type LocaleContextType = {
  locale: Locale;
  dateLocale: string;
  setLocale: (locale: Locale) => void;
  t: (key: string, fallback?: string) => string;
  options: typeof LOCALE_OPTIONS;
};

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

export function LocaleProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = useCallback((nextLocale: Locale) => {
    const normalized = normalizeLocale(nextLocale);
    setLocaleState(normalized);
    localStorage.setItem(LOCALE_STORAGE_KEY, normalized);
    document.cookie = `${LOCALE_COOKIE}=${normalized}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = normalized;
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      const savedLocale = localStorage.getItem(LOCALE_STORAGE_KEY);
      if (!savedLocale) return;

      const normalized = normalizeLocale(savedLocale);
      if (normalized !== locale) {
        setLocale(normalized);
      }
    });
  }, [locale, setLocale]);

  const value = useMemo<LocaleContextType>(
    () => ({
      locale,
      dateLocale: locale === "en" ? "en-US" : "id-ID",
      setLocale,
      t: (key, fallback) => translate(locale, key, fallback),
      options: LOCALE_OPTIONS,
    }),
    [locale, setLocale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used within a LocaleProvider");
  }
  return context;
}
