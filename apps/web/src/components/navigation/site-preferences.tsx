"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { copy } from "@/lib/copy";
import type { Locale } from "@/lib/api";
import { savePreference } from "@/lib/cookie-preferences";
type Preferences = {
  locale: Locale;
  theme: "light" | "dark";
  setLocale: (locale: Locale) => void;
  setTheme: (theme: "light" | "dark") => void;
};
const Context = createContext<Preferences | null>(null);
export function SitePreferences({
  locale: initialLocale,
  theme: initialTheme,
  children,
}: {
  locale: Locale;
  theme: "light" | "dark";
  children: React.ReactNode;
}) {
  const [locale, changeLocale] = useState(initialLocale),
    [theme, changeTheme] = useState(initialTheme);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = `BuzzUp — ${copy(locale).tagline}`;
    document.documentElement.dataset.theme = theme;
  }, [locale, theme]);
  useEffect(() => {
    const pointer = () => {
      document.documentElement.dataset.input = "pointer";
    };
    const keyboard = () => {
      document.documentElement.dataset.input = "keyboard";
    };
    window.addEventListener("pointerdown", pointer, { passive: true });
    window.addEventListener("keydown", keyboard, true);
    return () => {
      window.removeEventListener("pointerdown", pointer);
      window.removeEventListener("keydown", keyboard, true);
    };
  }, []);
  function setLocale(value: Locale) {
    changeLocale(value);
    const url = new URL(window.location.href);
    url.searchParams.set("lang", value);
    window.history.replaceState(
      window.history.state,
      "",
      url.pathname + url.search + url.hash,
    );
    savePreference("buzzup-locale", value);
  }
  function setTheme(value: "light" | "dark") {
    changeTheme(value);
    savePreference("buzzup-theme", value);
  }
  return (
    <Context.Provider value={{ locale, theme, setLocale, setTheme }}>
      {children}
    </Context.Provider>
  );
}
export function useSitePreferences() {
  const value = useContext(Context);
  if (!value) throw new Error("SitePreferences provider missing");
  return value;
}
