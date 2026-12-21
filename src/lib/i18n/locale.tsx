"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import type { Locale } from "./text";

export const LOCALE_STORAGE_KEY = "nx.ui.locale";

function isLocale(value: unknown): value is Locale {
  return value === "vi" || value === "en";
}

function readStoredLocale(): Locale | null {
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(raw) ? raw : null;
  } catch {
    return null;
  }
}

function writeStoredLocale(locale: Locale): void {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage errors (private browsing / restricted environments).
  }
}

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (vi: string, en: string) => string;
}

const LocaleContext = React.createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const isDemoRoute = pathname.replace(/\/$/, "") === "/demo";
  const defaultLocale: Locale = isDemoRoute ? "en" : "vi";

  const [locale, setLocaleState] = React.useState<Locale>(defaultLocale);
  const hasExplicitChoice = React.useRef(false);

  React.useEffect(() => {
    const stored = readStoredLocale();
    if (stored) {
      hasExplicitChoice.current = true;
      setLocaleState(stored);
    } else if (!hasExplicitChoice.current) {
      setLocaleState(defaultLocale);
    }
  }, [defaultLocale]);

  React.useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = React.useCallback((next: Locale) => {
    hasExplicitChoice.current = true;
    setLocaleState(next);
    writeStoredLocale(next);
  }, []);

  const t = React.useCallback(
    (vi: string, en: string) => (locale === "en" ? en : vi),
    [locale]
  );

  const value = React.useMemo(
    () => ({ locale, setLocale, t }),
    [locale, setLocale, t]
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = React.useContext(LocaleContext);
  if (!ctx) {
    return {
      locale: "vi",
      setLocale: () => {},
      t: (vi: string) => vi,
    };
  }
  return ctx;
}
