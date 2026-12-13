"use client";
import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useSitePreferences } from "./site-preferences";
import { localizedHref } from "@/lib/i18n/navigation";
export default function LocalizedLink({
  href,
  ...props
}: ComponentProps<typeof NextLink>) {
  const { locale } = useSitePreferences();
  let target = href;
  if (typeof href === "string") target = localizedHref(href, locale);
  else if (href.pathname?.startsWith("/") && !href.host && !href.hostname) {
    const query =
      typeof href.query === "string"
        ? Object.fromEntries(new URLSearchParams(href.query))
        : href.query;
    target = { ...href, query: { ...query, lang: locale } };
  }
  return <NextLink {...props} href={target} />;
}
