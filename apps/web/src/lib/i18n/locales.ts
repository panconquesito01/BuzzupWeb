export const locales = [
  { code: "es", name: "Español" },
  { code: "en", name: "English" },
  { code: "pt", name: "Português" },
  { code: "fr", name: "Français" },
  { code: "de", name: "Deutsch" },
  { code: "ru", name: "Русский" },
  { code: "zh", name: "简体中文" },
  { code: "ja", name: "日本語" },
] as const;
export type Locale = (typeof locales)[number]["code"];
export function normalizeLocale(value: unknown): Locale {
  return locales.some((l) => l.code === value) ? (value as Locale) : "es";
}
export const legalLocale = (locale: Locale) => locale;
