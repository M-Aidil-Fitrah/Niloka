"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe, Search, X } from "lucide-react";
import { SUPPORTED_CURRENCIES, useCurrency } from "@/context/currency-context";
import { useLocale } from "@/context/locale-context";
import { LOCALE_OPTIONS, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/styles";

type GlobalPreferencesSelectorProps = {
  className?: string;
  theme?: "light" | "dark";
};

export function GlobalPreferencesSelector({
  className,
  theme = "light",
}: GlobalPreferencesSelectorProps) {
  const { currentCurrency, setCurrency, config } = useCurrency();
  const { locale, setLocale, t } = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const portalPanelRef = useRef<HTMLDivElement>(null);
  const isDarkNavbar = theme === "dark";

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        containerRef.current?.contains(target) ||
        portalPanelRef.current?.contains(target)
      ) {
        return;
      }

      if (containerRef.current) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && window.innerWidth < 1024) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const filteredCurrencies = Object.values(SUPPORTED_CURRENCIES).filter(
    (currency) =>
      currency.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      currency.label.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const handleLocaleSelect = (nextLocale: Locale) => {
    setLocale(nextLocale);
  };

  const handleCurrencySelect = (code: string) => {
    setCurrency(code);
    setSearchQuery("");
  };

  const content = (
    <>
      <section>
        <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-ink-600">
          {t("preferences.language")}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(LOCALE_OPTIONS) as Locale[]).map((option) => {
            const item = LOCALE_OPTIONS[option];
            const isActive = locale === option;

            return (
              <button
                key={option}
                type="button"
                onClick={() => handleLocaleSelect(option)}
                className={cn(
                  "flex items-center justify-between rounded-2xl border px-3 py-2.5 text-left text-xs font-bold transition-all",
                  isActive
                    ? "border-brand-800 bg-brand-50 text-brand-950"
                    : "border-line bg-cream-50/35 text-ink-750 hover:border-brand-700/50",
                )}
              >
                <span>
                  <span className="block text-[10px] uppercase tracking-wider text-ink-600">
                    {item.code}
                  </span>
                  {item.nativeLabel}
                </span>
                {isActive && <Check className="h-4 w-4 text-brand-800" />}
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-5 border-t border-line/45 pt-4">
        <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-ink-600">
          {t("preferences.currency")}
        </p>
        <div className="relative mb-3 flex items-center gap-2 rounded-xl border border-line/30 bg-cream-100/70 px-3 py-2 text-xs font-semibold">
          <Search className="h-3.5 w-3.5 shrink-0 text-brand-700" />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={t("preferences.searchCurrency")}
            className="w-full bg-transparent text-xs font-semibold outline-none placeholder:text-ink-600/70"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="shrink-0 text-ink-600 transition-all hover:text-brand-950"
              aria-label="Clear currency search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="max-h-60 space-y-0.5 overflow-y-auto pr-1">
          {filteredCurrencies.length > 0 ? (
            filteredCurrencies.map((currency) => {
              const isActive = currentCurrency === currency.code;

              return (
                <button
                  key={currency.code}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onClick={() => handleCurrencySelect(currency.code)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-bold transition-all hover:bg-cream-100/50",
                    isActive ? "bg-cream-100 text-brand-900" : "text-ink-800",
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span className="text-base leading-none">{currency.flag}</span>
                    <span>{currency.label}</span>
                  </span>
                  <span className="text-[10px] font-extrabold text-gold-700">
                    {currency.code} ({currency.symbol})
                  </span>
                </button>
              );
            })
          ) : (
            <p className="p-3 text-center text-xs font-bold text-ink-600">
              {t("preferences.noCurrency")}
            </p>
          )}
        </div>
      </section>
    </>
  );

  const mobileDrawer = isOpen && typeof document !== "undefined"
    ? createPortal(
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            onClick={() => setIsOpen(false)}
            className="absolute inset-0 bg-brand-950/45 backdrop-blur-sm"
          />
          <div
            ref={portalPanelRef}
            className="absolute inset-x-0 bottom-0 z-50 flex max-h-[85vh] flex-col rounded-t-[2rem] border-t border-line/60 bg-white-soft p-5 pb-8 shadow-2xl animate-in slide-in-from-bottom duration-300"
          >
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line/60" />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-brand-950">
                {t("preferences.title")}
              </h2>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex size-8 items-center justify-center rounded-full border border-line bg-cream-100/50 text-brand-950 transition-all hover:bg-cream-100"
                aria-label={t("preferences.close")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 overflow-y-auto pr-1">{content}</div>
          </div>
        </div>,
        document.body,
      )
    : null;

  return (
    <div ref={containerRef} className={cn("relative", className ?? "inline-block")}>
      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        className={cn(
          "inline-flex h-10 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500",
          isDarkNavbar
            ? "border-white/20 bg-white/10 text-white-soft hover:bg-white/20"
            : "border-line/60 bg-cream-100/55 text-brand-950 hover:border-brand-700/40 hover:bg-cream-100",
        )}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={t("preferences.triggerLabel")}
      >
        <Globe className="h-3.5 w-3.5" />
        <span>
          {LOCALE_OPTIONS[locale].code} / {config.code}
        </span>
        <ChevronDown
          className={cn("h-3 w-3 transition-transform duration-200", isOpen && "rotate-180")}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-3 hidden w-80 rounded-3xl border border-line bg-white p-4 text-brand-950 shadow-xl animate-in slide-in-from-top-2 duration-200 lg:block">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-brand-950">
              {t("preferences.title")}
            </h2>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-full p-1 text-ink-600 transition-all hover:bg-cream-100 hover:text-brand-950"
              aria-label={t("preferences.close")}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {content}
        </div>
      )}

      {mobileDrawer}
    </div>
  );
}
