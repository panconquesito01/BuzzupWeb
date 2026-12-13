import { normalizeLocale, type Locale } from "./locales";
export function localizedHref(href: string, locale: Locale) {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const url = new URL(href, "https://buzzup.invalid");
  url.searchParams.set("lang", locale);
  return url.pathname + url.search + url.hash;
}
/** Event-time navigation reads the explicit URL choice so a just-saved profile locale is not replaced by a stale callback. */
export function navigationHref(href: string, fallback: Locale) {
  const chosen =
    typeof window === "undefined"
      ? fallback
      : normalizeLocale(
          new URLSearchParams(window.location.search).get("lang") ?? fallback,
        );
  return localizedHref(href, chosen);
}
