"use client";
import { useMemo } from "react";
import { useRouter as useNextRouter } from "next/navigation";
import { useSitePreferences } from "./site-preferences";
import { navigationHref } from "@/lib/i18n/navigation";
export function useRouter() {
  const router = useNextRouter(),
    { locale } = useSitePreferences();
  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) =>
        router.push(navigationHref(href, locale), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) =>
        router.replace(navigationHref(href, locale), options),
    }),
    [router, locale],
  );
}
