"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { HINDI_ENABLED, Locale, t as translate } from "./dictionary";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string) => string;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: "en",
  setLocale: () => {},
  t: (k) => k,
});

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("locale") as Locale | null;
      if (saved === "hi" && !HINDI_ENABLED) {
        // Someone who picked Hindi earlier goes back to English while the
        // switch is hidden — otherwise they'd be stuck with no way back.
        localStorage.setItem("locale", "en");
      } else if (saved === "en" || saved === "hi") {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of persisted preference on mount
        setLocaleState(saved);
      }
    } catch {}
  }, []);

  function setLocale(l: Locale) {
    if (l === "hi" && !HINDI_ENABLED) return;
    setLocaleState(l);
    try {
      localStorage.setItem("locale", l);
    } catch {}
  }

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t: (key) => translate(key, locale) }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
