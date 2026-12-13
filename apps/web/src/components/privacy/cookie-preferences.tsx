"use client";
import { message } from "@/lib/i18n/messages";

import { useEffect, useRef, useState } from "react";
import Link from "@/components/navigation/localized-link";
import { ShieldCheck, SlidersHorizontal } from "lucide-react";
import type { Locale } from "@/lib/api";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { saveCookieChoice, type CookieChoice } from "@/lib/cookie-preferences";
export function CookiePreferences({
  initial,
}: {
  initial: CookieChoice | null;
}) {
  const { locale } = useSitePreferences();

  const [open, setOpen] = useState(!initial),
    [configure, setConfigure] = useState(false),
    [functional, setFunctional] = useState(initial?.functional ?? false);
  const trigger = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const show = () => {
      trigger.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      setConfigure(true);
      setOpen(true);
    };
    window.addEventListener("buzzup-open-cookies", show);
    return () => window.removeEventListener("buzzup-open-cookies", show);
  }, []);
  function choose(value: boolean) {
    saveCookieChoice(value);
    setFunctional(value);
    setOpen(false);
    trigger.current?.focus();
  }
  if (!open) return null;
  return (
    <section
      className="cookie-panel"
      aria-label={message(
        locale,
        "Cookie preferences",
        "Preferencias de cookies",
      )}
    >
      <div className="cookie-heading">
        <ShieldCheck size={22} />
        <h2>
          {message(
            locale,
            "Your privacy, your choice.",
            "Tu privacidad, tú decides.",
          )}
        </h2>
      </div>
      <p>
        {message(
          locale,
          "Necessary cookies keep your session secure. Optional storage remembers your preferences and drafts. We do not use analytics or advertising cookies in this release.",
          "Las cookies necesarias protegen tu sesión. El almacenamiento opcional recuerda preferencias y borradores. Esta versión no usa cookies analíticas ni publicitarias.",
        )}{" "}
        <Link href="/legal/cookies">
          {message(locale, "Read the policy", "Ver la política")}
        </Link>
      </p>
      {configure && (
        <fieldset className="cookie-categories">
          <legend className="sr-only">
            {message(locale, "Categories", "Categorías")}
          </legend>
          <label>
            <input type="checkbox" checked disabled />
            {message(
              locale,
              "Strictly necessary · always active",
              "Estrictamente necesarias · siempre activas",
            )}
          </label>
          <label>
            <input
              type="checkbox"
              checked={functional}
              onChange={(e) => setFunctional(e.target.checked)}
            />
            {message(
              locale,
              "Optional functional storage",
              "Funcionales opcionales",
            )}
          </label>
          <label>
            <input type="checkbox" checked={false} disabled />
            {message(
              locale,
              "Analytics · not used",
              "Analíticas · no se utilizan",
            )}
          </label>
          <label>
            <input type="checkbox" checked={false} disabled />
            {message(
              locale,
              "Advertising · not used",
              "Publicitarias · no se utilizan",
            )}
          </label>
        </fieldset>
      )}
      <div className="cookie-actions">
        <button className="button button-outline" onClick={() => choose(false)}>
          {message(locale, "Necessary only", "Solo necesarias")}
        </button>
        {configure ? (
          <button
            className="button button-ink"
            onClick={() => choose(functional)}
          >
            {message(locale, "Save my choice", "Guardar mi elección")}
          </button>
        ) : (
          <>
            <button
              className="button button-outline"
              onClick={() => setConfigure(true)}
            >
              <SlidersHorizontal size={16} />
              {message(locale, "Configure", "Configurar")}
            </button>
            <button className="button button-ink" onClick={() => choose(true)}>
              {message(
                locale,
                "Allow available options",
                "Permitir opcionales disponibles",
              )}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
export function CookieSettingsLink({ locale }: { locale: Locale }) {
  return (
    <button
      className="cookie-settings-link"
      onClick={() => window.dispatchEvent(new Event("buzzup-open-cookies"))}
    >
      {message(locale, "Cookie preferences", "Preferencias de cookies")}
    </button>
  );
}
