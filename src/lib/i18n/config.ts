export const SUPPORTED_LOCALES = ["id", "en"] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "id";
export const LOCALE_COOKIE = "niloka_locale";
export const LOCALE_STORAGE_KEY = "niloka_locale";

export const LOCALE_OPTIONS: Record<Locale, { code: string; label: string; nativeLabel: string }> = {
  id: {
    code: "ID",
    label: "Indonesian",
    nativeLabel: "Indonesia",
  },
  en: {
    code: "EN",
    label: "English",
    nativeLabel: "English",
  },
};

export function isSupportedLocale(value: string | null | undefined): value is Locale {
  return SUPPORTED_LOCALES.includes(value as Locale);
}

export function normalizeLocale(value: string | null | undefined): Locale {
  return isSupportedLocale(value) ? value : DEFAULT_LOCALE;
}
