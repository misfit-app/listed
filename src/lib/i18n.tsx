import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import en from "@/locales/en.json";
import ptBR from "@/locales/pt-BR.json";
import { supabase } from "@/integrations/supabase/client";

export type Locale = "en" | "pt-BR";

export const LOCALES: { code: Locale; short: string; label: string }[] = [
  { code: "en", short: "EN", label: "English" },
  { code: "pt-BR", short: "PT", label: "Português (BR)" },
];

const dictionaries: Record<Locale, unknown> = { en, "pt-BR": ptBR };

/** Intl locale used for number, currency and date formatting. */
export const INTL_LOCALE: Record<Locale, string> = {
  en: "en-US",
  "pt-BR": "pt-BR",
};

const STORAGE_KEY = "listed.locale";

function lookup(dict: unknown, key: string): string | undefined {
  const value = key.split(".").reduce<unknown>((acc, part) => {
    if (acc && typeof acc === "object" && part in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, dict);
  return typeof value === "string" ? value : undefined;
}

function interpolate(template: string, vars?: Record<string, string | number>) {
  if (!vars) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_match, name: string) =>
    name in vars ? String(vars[name]) : `{{${name}}}`,
  );
}

export type TranslateFn = (key: string, vars?: Record<string, string | number>) => string;

type I18nValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: TranslateFn;
  intlLocale: string;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  // English is always the starting point — no automatic detection.
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    let cancelled = false;

    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "pt-BR") setLocaleState(stored);

    void (async () => {
      const { data } = await supabase.auth.getSession();
      const userId = data.session?.user.id;
      if (!userId || cancelled) return;
      const { data: prefs } = await supabase
        .from("user_preferences")
        .select("locale")
        .eq("user_id", userId)
        .maybeSingle();
      const remote = prefs?.locale;
      if (!cancelled && (remote === "en" || remote === "pt-BR")) setLocaleState(remote);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable */
    }
    void (async () => {
      const { data } = await supabase.auth.getSession();
      const userId = data.session?.user.id;
      if (!userId) return;
      await supabase
        .from("user_preferences")
        .upsert({ user_id: userId, locale: next }, { onConflict: "user_id" });
    })();
  }, []);

  const value = useMemo<I18nValue>(() => {
    const t: TranslateFn = (key, vars) =>
      interpolate(lookup(dictionaries[locale], key) ?? lookup(en, key) ?? key, vars);
    return { locale, setLocale, t, intlLocale: INTL_LOCALE[locale] };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

const FALLBACK_I18N: I18nValue = {
  locale: "en",
  setLocale: () => {},
  t: (key, vars) => interpolate(lookup(en, key) ?? key, vars),
  intlLocale: INTL_LOCALE.en,
};

export function useI18n(): I18nValue {
  // Fall back to English instead of throwing, so a missing/stale provider
  // (e.g. during a hot reload) never blanks the whole page.
  return useContext(I18nContext) ?? FALLBACK_I18N;
}


export function useT(): TranslateFn {
  return useI18n().t;
}
