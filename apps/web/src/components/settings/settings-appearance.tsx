"use client";
import { useState, useSyncExternalStore } from "react";
import { Sun, Moon, Check, Globe2, Rows3, Cookie } from "lucide-react";
import { SelectField } from "@/components/controls/select-field";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { CookieSettingsLink } from "@/components/privacy/cookie-preferences";
import { locales } from "@/lib/i18n/locales";
import { message } from "@/lib/i18n/messages";
import { functionalAllowed, savePreference } from "@/lib/cookie-preferences";
import { copy } from "@/lib/copy";
import type { Locale } from "@/lib/api";
const subscribe = (fn: () => void) => {
  window.addEventListener("buzzup-cookie-choice", fn);
  return () => window.removeEventListener("buzzup-cookie-choice", fn);
};
export function SettingsAppearance({
  density,
}: {
  density: "comfortable" | "compact";
}) {
  const { locale, setLocale, theme, setTheme } = useSitePreferences();
  const t = copy(locale);
  const [selectedDensity, setDensity] = useState(density);
  const functional = useSyncExternalStore(
    subscribe,
    functionalAllowed,
    () => false,
  );
  return (
    <div className="settings-panel-body">
      <div className="settings-option settings-option-first">
        <h3>{message(locale, "Theme", "Tema")}</h3>
        <div
          className="settings-theme-options"
          role="group"
          aria-label={message(locale, "Theme", "Tema")}
        >
          {(["light", "dark"] as const).map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={theme === value}
              className="settings-theme-choice"
              onClick={() => setTheme(value)}
            >
              <span
                className="settings-theme-preview"
                data-preview={value}
                aria-hidden="true"
              >
                <i />
                <i />
                <i />
              </span>
              <span>
                {value === "light" ? (
                  <Sun size={17} aria-hidden="true" />
                ) : (
                  <Moon size={17} aria-hidden="true" />
                )}
                {value === "light"
                  ? message(locale, "Light", "Claro")
                  : message(locale, "Dark", "Oscuro")}
                {theme === value && <Check size={17} aria-hidden="true" />}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="settings-preference-row">
        <div>
          <h3>
            <Globe2 size={18} aria-hidden="true" />
            {message(locale, "Language", "Idioma")}
          </h3>
          <p>
            {message(
              locale,
              "Choose the language of the interface.",
              "Elige el idioma de la interfaz.",
            )}
          </p>
        </div>
        <SelectField
          aria-label={message(locale, "Language", "Idioma")}
          value={locale}
          onValueChange={(v) => setLocale(v as Locale)}
        >
          {locales.map((l) => (
            <option key={l.code} value={l.code} lang={l.code}>
              {l.name}
            </option>
          ))}
        </SelectField>
      </div>
      <div className="settings-preference-row">
        <div>
          <h3>
            <Rows3 size={18} aria-hidden="true" />
            {t.feedView}
          </h3>
          <p>
            {message(
              locale,
              "Saved for your feed when functional cookies are enabled.",
              "Se guarda para tu feed si habilitas las cookies funcionales.",
            )}
          </p>
        </div>
        <SelectField
          aria-label={t.feedView}
          value={selectedDensity}
          onValueChange={(v) => {
            setDensity(v as typeof selectedDensity);
            savePreference("buzzup-density", v);
          }}
        >
          <option value="comfortable">{t.comfortable}</option>
          <option value="compact">{t.compact}</option>
        </SelectField>
      </div>
      <div className="settings-explanation">
        <Cookie size={21} aria-hidden="true" />
        <div>
          <p>
            {functional
              ? message(
                  locale,
                  "Preferences are remembered in this browser.",
                  "Las preferencias se recuerdan en este navegador.",
                )
              : message(
                  locale,
                  "Allow functional cookies to remember your preferences on your next visit.",
                  "Permite las cookies funcionales para recordar tus preferencias en tu próxima visita.",
                )}
          </p>
          <CookieSettingsLink locale={locale} />
        </div>
      </div>
    </div>
  );
}
