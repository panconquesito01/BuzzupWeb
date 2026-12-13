"use client";
import { SelectField } from "@/components/controls/select-field";
import { message } from "@/lib/i18n/messages";
import { Globe2 } from "lucide-react";
import { locales } from "@/lib/i18n/locales";
import { useSitePreferences } from "./site-preferences";
export function LanguageSelector() {
  const { locale, setLocale } = useSitePreferences();
  return (
    <label className="language-selector">
      <Globe2 size={16} />
      <span className="sr-only">{message(locale, "Language", "Idioma")}</span>
      <SelectField
        compact
        value={locale}
        onValueChange={(selected) => setLocale(selected as typeof locale)}
        aria-label={message(locale, "Language", "Idioma")}
      >
        {locales.map((l) => (
          <option key={l.code} value={l.code} lang={l.code}>
            {l.name}
          </option>
        ))}
      </SelectField>
    </label>
  );
}
