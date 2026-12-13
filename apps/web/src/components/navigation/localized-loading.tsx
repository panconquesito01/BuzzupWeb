"use client";
import { useSitePreferences } from "./site-preferences";
import { copy } from "@/lib/copy";
export function LocalizedLoading() {
  const { locale } = useSitePreferences();
  return <p role="status">{copy(locale).loading}…</p>;
}
