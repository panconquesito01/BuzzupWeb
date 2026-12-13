import { normalizeLocale } from "./i18n/locales";
import "server-only";
import { headers } from "next/headers";
import { cookies } from "next/headers";
import { parseCookieChoice } from "./cookie-preferences";
export async function serverPreferences() {
  const jar = await cookies();
  const explicitLocale = (await headers()).get("x-buzzup-locale");
  const choice = parseCookieChoice(jar.get("buzzup-consent")?.value);
  const allowed = choice?.functional === true;
  return {
    choice,
    muted: !(allowed && jar.get("buzzup-sound")?.value === "on"),
    locale: normalizeLocale(
      explicitLocale ?? (allowed ? jar.get("buzzup-locale")?.value : "es"),
    ),
    theme:
      allowed && jar.get("buzzup-theme")?.value === "dark"
        ? ("dark" as const)
        : ("light" as const),
    density:
      allowed && jar.get("buzzup-density")?.value === "compact"
        ? ("compact" as const)
        : ("comfortable" as const),
  };
}
