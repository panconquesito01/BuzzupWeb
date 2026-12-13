"use client";
import { message } from "@/lib/i18n/messages";

import { usePathname } from "next/navigation";
import Link from "@/components/navigation/localized-link";
import useSWR from "swr";
import { Search, Moon, Sun, ArrowUpRight } from "lucide-react";
import { currentAccount } from "@/lib/api";
import { copy } from "@/lib/copy";
import { Avatar, Brand } from "@/components/ui";
import { PrimaryNavigation } from "./primary-navigation";
import { LanguageSelector } from "@/components/navigation/language-selector";
import { useSitePreferences } from "./site-preferences";
export function RouteShell({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    { locale, theme, setTheme } = useSitePreferences(),
    t = copy(locale);
  const { data: me } = useSWR("account", currentAccount, {
    shouldRetryOnError: false,
  });
  if (path === "/" || path.startsWith("/post/")) return children;
  return (
    <div className="app-shell route-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Brand />
          <form action="/" className="search-box">
            <input type="hidden" name="lang" value={locale} />
            <Search size={19} />
            <input name="query" aria-label={t.search} placeholder={t.search} />
            <button type="submit" className="icon-button" aria-label={t.search}>
              <ArrowUpRight size={17} />
            </button>
          </form>
          <div className="top-actions">
            <LanguageSelector />

            <button
              className="icon-button"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              aria-label={t.theme}
            >
              {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
            </button>
            {me ? (
              <Link
                href={`/u/${me.username}`}
                className="account-button"
                aria-label={t.profile}
              >
                <Avatar name={me.username} src={me.avatarUrl} size="small" />
              </Link>
            ) : (
              <Link href="/sign-in" className="button button-small button-ink">
                {t.signin}
              </Link>
            )}
          </div>
        </div>
      </header>
      <div className="route-layout">
        <aside className="sidebar">
          <div className="sidebar-sticky">
            <p className="sidebar-tagline">{t.tagline}</p>
            <PrimaryNavigation locale={locale} me={me ?? null} />
            <div className="route-sidebar-bottom">
              <Link href="/ayuda">{message(locale, "Help", "Ayuda")}</Link>
              <Link href="/legal">
                {message(locale, "Legal center", "Centro legal")}
              </Link>
            </div>
          </div>
        </aside>
        <div className="route-content">{children}</div>
      </div>
      <PrimaryNavigation locale={locale} me={me ?? null} mobile />
    </div>
  );
}
