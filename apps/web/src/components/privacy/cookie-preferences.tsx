"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ShieldCheck, SlidersHorizontal } from "lucide-react";
import type { Locale } from "@/lib/api";
import { saveCookieChoice, type CookieChoice } from "@/lib/cookie-preferences";
export function CookiePreferences({
  initial,
  locale,
}: {
  initial: CookieChoice | null;
  locale: Locale;
}) {
  const en = locale === "en";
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
      aria-label={en ? "Cookie preferences" : "Preferencias de cookies"}
    >
      <div className="cookie-heading">
        <ShieldCheck size={22} />
        <h2>
          {en ? "Your privacy, your choice." : "Tu privacidad, tú decides."}
        </h2>
      </div>
      <p>
        {en
          ? "Necessary cookies keep your session secure. Optional storage remembers your preferences and drafts. We do not use analytics or advertising cookies in this release."
          : "Las cookies necesarias protegen tu sesión. El almacenamiento opcional recuerda preferencias y borradores. Esta versión no usa cookies analíticas ni publicitarias."}{" "}
        <Link href="/legal/cookies">
          {en ? "Read the policy" : "Ver la política"}
        </Link>
      </p>
      {configure && (
        <fieldset className="cookie-categories">
          <legend className="sr-only">
            {en ? "Categories" : "Categorías"}
          </legend>
          <label>
            <input type="checkbox" checked disabled />
            {en
              ? "Strictly necessary · always active"
              : "Estrictamente necesarias · siempre activas"}
          </label>
          <label>
            <input
              type="checkbox"
              checked={functional}
              onChange={(e) => setFunctional(e.target.checked)}
            />
            {en ? "Optional functional storage" : "Funcionales opcionales"}
          </label>
          <label>
            <input type="checkbox" checked={false} disabled />
            {en ? "Analytics · not used" : "Analíticas · no se utilizan"}
          </label>
          <label>
            <input type="checkbox" checked={false} disabled />
            {en ? "Advertising · not used" : "Publicitarias · no se utilizan"}
          </label>
        </fieldset>
      )}
      <div className="cookie-actions">
        <button className="button button-outline" onClick={() => choose(false)}>
          {en ? "Necessary only" : "Solo necesarias"}
        </button>
        {configure ? (
          <button
            className="button button-ink"
            onClick={() => choose(functional)}
          >
            {en ? "Save my choice" : "Guardar mi elección"}
          </button>
        ) : (
          <>
            <button
              className="button button-outline"
              onClick={() => setConfigure(true)}
            >
              <SlidersHorizontal size={16} />
              {en ? "Configure" : "Configurar"}
            </button>
            <button className="button button-ink" onClick={() => choose(true)}>
              {en
                ? "Allow available options"
                : "Permitir opcionales disponibles"}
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
      {locale === "es" ? "Preferencias de cookies" : "Cookie preferences"}
    </button>
  );
}
