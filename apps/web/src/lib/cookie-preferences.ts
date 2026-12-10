export type CookieChoice = {
  v: 1;
  necessary: true;
  functional: boolean;
  analytics: false;
  advertising: false;
  savedAt: string;
};
export function parseCookieChoice(
  value: string | undefined,
): CookieChoice | null {
  try {
    if (!value) return null;
    const c = JSON.parse(decodeURIComponent(value));
    const age = Date.now() - Date.parse(c.savedAt);
    if (
      c.v !== 1 ||
      c.necessary !== true ||
      typeof c.functional !== "boolean" ||
      c.analytics !== false ||
      c.advertising !== false ||
      !Number.isFinite(age) ||
      age > 180 * 86400000 ||
      age < -300000
    )
      return null;
    return c;
  } catch {
    return null;
  }
}
export function cookieValue(name: string) {
  if (typeof document === "undefined") return undefined;
  return document.cookie
    .split("; ")
    .find((x) => x.startsWith(name + "="))
    ?.slice(name.length + 1);
}
export function functionalAllowed() {
  return parseCookieChoice(cookieValue("buzzup-consent"))?.functional === true;
}
export function savePreference(
  name: "buzzup-theme" | "buzzup-locale" | "buzzup-density" | "buzzup-sound",
  value: string,
) {
  if (functionalAllowed())
    document.cookie = `${name}=${encodeURIComponent(value)};Path=/;Max-Age=15552000;SameSite=Lax${location.protocol === "https:" ? ";Secure" : ""}`;
}
export function saveCookieChoice(functional: boolean) {
  const c: CookieChoice = {
    v: 1,
    necessary: true,
    functional,
    analytics: false,
    advertising: false,
    savedAt: new Date().toISOString(),
  };
  document.cookie = `buzzup-consent=${encodeURIComponent(JSON.stringify(c))};Path=/;Max-Age=15552000;SameSite=Lax${location.protocol === "https:" ? ";Secure" : ""}`;
  if (!functional) {
    for (const name of [
      "buzzup-theme",
      "buzzup-locale",
      "buzzup-density",
      "buzzup-sound",
    ])
      document.cookie = `${name}=;Path=/;Max-Age=0;SameSite=Lax`;
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith("buzzup:draft:"))
        .forEach((k) => localStorage.removeItem(k));
    } catch {}
  }
  window.dispatchEvent(new Event("buzzup-cookie-choice"));
  return c;
}
