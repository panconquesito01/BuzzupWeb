import pt from "./messages/pt.json";
import fr from "./messages/fr.json";
import de from "./messages/de.json";
import ru from "./messages/ru.json";
import zh from "./messages/zh.json";
import ja from "./messages/ja.json";
import type { Locale } from "./locales";
const catalogs: Record<Exclude<Locale, "es" | "en">, Record<string, string>> = {
  pt,
  fr,
  de,
  ru,
  zh,
  ja,
};
export function message(
  locale: Locale,
  english: string,
  spanish = english,
): string {
  if (locale === "es") return spanish;
  if (locale === "en") return english;
  return catalogs[locale][english] ?? english;
}
export function formatMessage(
  locale: Locale,
  english: string,
  spanish: string,
  args: unknown[],
): string {
  return message(locale, english, spanish).replace(
    /\{(\d+)\}/g,
    (_, index: string) => String(args[Number(index)] ?? ""),
  );
}
export function translateRecord<T extends Record<string, string>>(
  locale: Locale,
  english: T,
  spanish: T,
): T {
  return Object.fromEntries(
    Object.keys(english).map((k) => [
      k,
      message(locale, english[k], spanish[k]),
    ]),
  ) as T;
}
