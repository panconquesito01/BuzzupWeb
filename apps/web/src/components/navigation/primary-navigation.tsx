"use client";
import { message } from "@/lib/i18n/messages";

import Link from "@/components/navigation/localized-link";
import { usePathname } from "next/navigation";
import {
  Compass,
  Users,
  Bookmark,
  Film,
  Smile,
  Settings,
  Plus,
} from "lucide-react";
import type { Account, Locale } from "@/lib/api";
import { copy } from "@/lib/copy";
type Kind = "discover" | "following" | "saved";
export function PrimaryNavigation({
  locale,
  me,
  kind,
  mobile = false,
  onNavigate,
  onProfile,
  onCreate,
}: {
  locale: Locale;
  me: Account | null;
  kind?: Kind;
  mobile?: boolean;
  onNavigate?: (kind: Kind) => void;
  onProfile?: () => void;
  onCreate?: () => void;
}) {
  const t = copy(locale),
    path = usePathname();
  const items = [
    { key: "discover", label: t.forYou, Icon: Compass, href: "/" },
    {
      key: "following",
      label: t.following,
      Icon: Users,
      href: "/?view=following",
    },
    { key: "saved", label: t.saved, Icon: Bookmark, href: "/?view=saved" },
    { key: "reels", label: "Reels", Icon: Film, href: "/reels" },
    {
      key: "profile",
      label: t.profile,
      Icon: Smile,
      href: me ? `/u/${me.username}` : "/sign-in",
    },
    {
      key: "settings",
      label: message(locale, "Settings", "Configuración"),
      Icon: Settings,
      href: "/settings",
    },
  ];
  return (
    <>
      <nav
        className={mobile ? "mobile-nav" : "primary-navigation"}
        aria-label={
          mobile
            ? message(locale, "Mobile navigation", "Navegación móvil")
            : message(locale, "Main navigation", "Navegación principal")
        }
      >
        {items
          .filter(
            (item) => !mobile || !["following", "settings"].includes(item.key),
          )
          .map(({ key, label, Icon, href }) => {
            const active =
              kind === key ||
              (key === "reels" && path === "/reels") ||
              (key === "profile" && path === href) ||
              (key === "settings" && path === "/settings");
            return (
              <Link
                key={key}
                href={href}
                className={
                  mobile
                    ? active
                      ? "active"
                      : ""
                    : `nav-item ${active ? "active" : ""}`
                }
                aria-label={label}
                aria-current={active ? "page" : undefined}
                onClick={(event) => {
                  if (
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey
                  )
                    return;
                  if (
                    onNavigate &&
                    ["discover", "following", "saved"].includes(key)
                  ) {
                    event.preventDefault();
                    onNavigate(key as Kind);
                  } else if (key === "profile" && onProfile) {
                    event.preventDefault();
                    onProfile();
                  }
                }}
              >
                <Icon size={22} />
                <span>
                  {mobile && key === "profile"
                    ? message(locale, "Profile", "Perfil")
                    : label}
                </span>
                {active && !mobile && <span className="active-dot" />}
              </Link>
            );
          })}
        {mobile &&
          (onCreate ? (
            <button aria-label={t.create} onClick={onCreate}>
              <Plus size={23} />
              <span>{t.publish}</span>
            </button>
          ) : (
            <Link href="/create" aria-label={t.create}>
              <Plus size={23} />
              <span>{t.publish}</span>
            </Link>
          ))}
      </nav>
      {!mobile &&
        (onCreate ? (
          <button
            className="button button-coral create-main"
            onClick={onCreate}
          >
            <Plus size={19} />
            {t.create}
          </button>
        ) : (
          <Link href="/create" className="button button-coral create-main">
            <Plus size={19} />
            {t.create}
          </Link>
        ))}
    </>
  );
}
