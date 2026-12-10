"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import useSWR from "swr";
import { Search, Globe2, Moon, Sun, ArrowUpRight } from "lucide-react";
import { currentAccount } from "@/lib/api";
import { copy } from "@/lib/copy";
import { Avatar, Brand } from "@/components/ui";
import { PrimaryNavigation } from "./primary-navigation";
import { useSitePreferences } from "./site-preferences";
export function RouteShell({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    { locale, theme, setLocale, setTheme } = useSitePreferences(),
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
            <Search size={19} />
            <input name="query" aria-label={t.search} placeholder={t.search} />
            <button type="submit" className="icon-button" aria-label={t.search}>
              <ArrowUpRight size={17} />
            </button>
          </form>
          <div className="top-actions">
            <button
              className="language-button"
              onClick={() => setLocale(locale === "es" ? "en" : "es")}
              aria-label={t.language}
            >
              <Globe2 size={16} />
              {locale.toUpperCase()}
            </button>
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
              <Link href="/ayuda">{locale === "es" ? "Ayuda" : "Help"}</Link>
              <Link href="/legal">
                {locale === "es" ? "Centro legal" : "Legal center"}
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
