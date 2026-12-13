"use client";
import { message } from "@/lib/i18n/messages";
import { useSitePreferences } from "./site-preferences";
export function SkipLink() {
  const { locale } = useSitePreferences();
  return (
    <a className="skip-link" href="#main">
      {message(locale, "Skip to content", "Saltar al contenido")}
    </a>
  );
}
