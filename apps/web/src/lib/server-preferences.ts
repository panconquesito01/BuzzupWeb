import "server-only";
import { cookies } from "next/headers";
import { parseCookieChoice } from "./cookie-preferences";
export async function serverPreferences() {
  const jar = await cookies();
  const choice = parseCookieChoice(jar.get("buzzup-consent")?.value);
  const allowed = choice?.functional === true;
  return {
    choice,
    muted: !(allowed && jar.get("buzzup-sound")?.value === "on"),
    locale:
      allowed && jar.get("buzzup-locale")?.value === "en"
        ? ("en" as const)
        : ("es" as const),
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
