import { Globe } from "lucide-react";
import { LOCALES, useI18n, type Locale } from "@/lib/i18n";

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();

  return (
    <div className="flex items-center gap-2">
      <Globe aria-hidden className="h-3.5 w-3.5 text-muted-foreground" />
      <label htmlFor="language-switcher" className="sr-only">
        {t("common.language")}
      </label>
      <select
        id="language-switcher"
        value={locale}
        onChange={(event) => setLocale(event.target.value as Locale)}
        className="label-caps cursor-pointer border-none bg-transparent text-muted-foreground outline-none transition-colors hover:text-foreground"
      >
        {LOCALES.map((item) => (
          <option key={item.code} value={item.code}>
            {item.short}
          </option>
        ))}
      </select>
    </div>
  );
}
