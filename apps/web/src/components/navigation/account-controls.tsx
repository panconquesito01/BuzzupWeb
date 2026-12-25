"use client";
import { useEffect, useId, useRef, useState } from "react";
import {
  Shield,
  UserRound,
  Settings,
  LogOut,
  ChevronDown,
  Bookmark,
} from "lucide-react";
import { useSWRConfig } from "swr";
import { type Account, type Locale } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { message } from "@/lib/i18n/messages";
import { useSignOut } from "@/components/privacy/sign-out";
import Link from "@/components/navigation/localized-link";
import { useRouter } from "./use-localized-router";
import { Avatar } from "@/components/ui";
import { signalActivity } from "@/components/notifications/activity";
import { NotificationBell } from "@/components/notifications/notification-bell";
export function AccountControls({
  me,
  locale,
}: {
  me: Account;
  locale: Locale;
}) {
  return (
    <>
      <NotificationBell
        key={`notifications:${me.id}`}
        accountId={me.id}
        locale={locale}
      />
      <AccountMenu key={`menu:${me.id}`} me={me} locale={locale} />
    </>
  );
}
function AccountMenu({ me, locale }: { me: Account; locale: Locale }) {
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    lock = useRef(false),
    id = useId();
  const { mutate } = useSWRConfig(),
    router = useRouter(),
    signOut = useSignOut();
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() =>
      root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus(),
    );
    const outside = (e: PointerEvent) => {
      if (e.target instanceof Node && !root.current?.contains(e.target))
        setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape, true);
    };
  }, [open]);
  async function logout() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      if (!(await signOut(me.id))) return;
      signalActivity(me.id);
      await mutate("account", null, { revalidate: false });
      await mutate(
        (key) =>
          Array.isArray(key) &&
          ["notification-summary", "notification-list"].includes(
            String(key[0]),
          ),
        undefined,
        { revalidate: false },
      );
      setOpen(false);
      router.replace("/");
    } catch (e) {
      setError(errorText(e, locale));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="account-menu" ref={root}>
      <button
        ref={trigger}
        className="account-button account-menu-trigger"
        aria-label={message(locale, "Account menu", "Menú de cuenta")}
        aria-expanded={open}
        aria-controls={id}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Avatar name={me.username} src={me.avatarUrl} size="small" />
        <ChevronDown size={13} aria-hidden="true" />
      </button>
      {open && (
        <div
          className="account-popover"
          id={id}
          role="menu"
          aria-label={message(locale, "Account menu", "Menú de cuenta")}
          onKeyDown={(e) => {
            if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key))
              return;
            e.preventDefault();
            const items = Array.from(
              e.currentTarget.querySelectorAll<HTMLElement>(
                '[role="menuitem"]:not([disabled])',
              ),
            );
            const i = items.indexOf(document.activeElement as HTMLElement);
            items[
              e.key === "Home"
                ? 0
                : e.key === "End"
                  ? items.length - 1
                  : (i + (e.key === "ArrowUp" ? -1 : 1) + items.length) %
                    items.length
            ]?.focus();
          }}
        >
          <div className="account-popover-identity">
            <Avatar name={me.username} src={me.avatarUrl} />
            <strong>@{me.username}</strong>
          </div>
          <Link
            role="menuitem"
            href={`/u/${me.username}`}
            onClick={() => setOpen(false)}
          >
            <UserRound size={18} aria-hidden="true" />
            {copy(locale).profile}
          </Link>
          <Link role="menuitem" href="/settings" onClick={() => setOpen(false)}>
            <Settings size={18} aria-hidden="true" />
            {message(locale, "Settings", "Configuración")}
          </Link>
          <Link
            role="menuitem"
            href="/?view=saved"
            onClick={() => setOpen(false)}
          >
            <Bookmark size={18} aria-hidden="true" />
            {copy(locale).saved}
          </Link>
          {(me.role === "moderator" || me.role === "admin") && (
            <Link
              role="menuitem"
              href="/moderation"
              onClick={() => setOpen(false)}
            >
              <Shield size={18} aria-hidden="true" />
              {message(locale, "Moderation", "Moderación")}
            </Link>
          )}
          <button
            role="menuitem"
            className="account-signout"
            disabled={busy}
            onClick={() => void logout()}
          >
            <LogOut size={18} aria-hidden="true" />
            {busy
              ? message(locale, "Signing out…", "Cerrando sesión…")
              : copy(locale).signout}
          </button>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
