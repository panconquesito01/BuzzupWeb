"use client";
import { useRef, useState, useId } from "react";
import useSWRInfinite from "swr/infinite";
import { useSWRConfig } from "swr";
import { Bell, Check, CheckCheck, Settings } from "lucide-react";
import { api, ApiError, type Locale } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { message } from "@/lib/i18n/messages";
import { Avatar } from "@/components/ui";
import Link from "@/components/navigation/localized-link";
import { useRouter } from "@/components/navigation/use-localized-router";
import {
  activityPage,
  activityText,
  signalActivity,
  type Activity,
  type ActivityPage,
} from "./activity";
export function NotificationCenter({
  accountId,
  locale,
  onClose,
}: {
  accountId: string;
  locale: Locale;
  onClose: () => void;
}) {
  const [unread, setUnread] = useState(false);
  return (
    <div className="notification-center">
      <div className="notification-center-tools">
        <div
          className="notification-filters"
          role="group"
          aria-label={message(locale, "Notifications", "Notificaciones")}
        >
          <button aria-pressed={!unread} onClick={() => setUnread(false)}>
            {message(locale, "All", "Todo")}
          </button>
          <button aria-pressed={unread} onClick={() => setUnread(true)}>
            {message(locale, "Unread", "Sin leer")}
          </button>
        </div>
        <Link
          href="/settings?section=notifications"
          onClick={onClose}
          className="icon-button"
          aria-label={message(
            locale,
            "Notification settings",
            "Configuración de notificaciones",
          )}
        >
          <Settings size={19} />
        </Link>
      </div>
      <NotificationResults
        key={`${accountId}:${unread}`}
        accountId={accountId}
        locale={locale}
        unread={unread}
        onClose={onClose}
      />
    </div>
  );
}
function NotificationResults({
  accountId,
  locale,
  unread,
  onClose,
}: {
  accountId: string;
  locale: Locale;
  unread: boolean;
  onClose: () => void;
}) {
  const scope = useId(),
    lock = useRef(false),
    router = useRouter();
  const { mutate: globalMutate } = useSWRConfig();
  const [busy, setBusy] = useState(false),
    [failure, setFailure] = useState("");
  const { data, error, isLoading, isValidating, size, setSize, mutate } =
    useSWRInfinite<ActivityPage>(
      (index, previous) =>
        index && !previous?.nextCursor
          ? null
          : [
              "notification-list",
              accountId,
              unread,
              scope,
              index ? (previous?.nextCursor ?? "") : "",
            ],
      ([, , , , cursor]) => activityPage(unread, String(cursor)),
      { shouldRetryOnError: false, refreshInterval: 30000 },
    );
  const items = [
    ...new Map(
      (data?.flatMap((p) => p.items) ?? []).map((n) => [n.id, n]),
    ).values(),
  ];
  async function write(id?: string, href?: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setFailure("");
    try {
      await api(
        id ? `/me/notifications/${id}/read` : "/me/notifications/read-all",
        { method: "PUT" },
      );
      await Promise.allSettled([
        mutate(),
        globalMutate(["notification-summary", accountId]),
      ]);
      signalActivity(accountId);
      if (href) {
        onClose();
        router.push(href);
      }
    } catch (e) {
      setFailure(
        e instanceof ApiError && e.code === "notification_unavailable"
          ? message(
              locale,
              "This notification is no longer available.",
              "Esta notificación ya no está disponible.",
            )
          : errorText(e, locale),
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function href(n: Activity) {
    return n.postId
      ? `/post/${n.postId}${n.commentId ? `?comment=${n.commentId}` : ""}`
      : `/u/${n.username}`;
  }
  return (
    <div className="notification-results" aria-busy={isLoading}>
      <button
        className="notification-read-all"
        disabled={busy || !data?.[0]?.unreadCount}
        onClick={() => void write()}
      >
        <CheckCheck size={17} aria-hidden="true" />
        {message(locale, "Mark all as read", "Marcar todas como leídas")}
      </button>
      {isLoading && <p role="status">{copy(locale).loading}…</p>}
      {error && (
        <div className="notification-empty">
          <p className="form-error" role="alert">
            {errorText(error, locale)}
          </p>
          <button
            className="button button-outline"
            onClick={() => void mutate().catch(() => {})}
          >
            {copy(locale).retry}
          </button>
        </div>
      )}
      {failure && (
        <p className="form-error" role="alert">
          {failure}
        </p>
      )}
      {!isLoading && !error && !items.length && (
        <div className="notification-empty">
          <Bell size={30} aria-hidden="true" />
          <p>
            {unread
              ? message(
                  locale,
                  "You have no unread notifications.",
                  "No tienes notificaciones sin leer.",
                )
              : message(
                  locale,
                  "You have no notifications yet.",
                  "Todavía no tienes notificaciones.",
                )}
          </p>
        </div>
      )}
      <ul className="notification-list">
        {items.map((n) => (
          <li key={n.id} className={n.isRead ? "" : "notification-unread"}>
            <Link
              href={href(n)}
              onClick={(e) => {
                if (busy) {
                  e.preventDefault();
                  return;
                }
                if (!n.isRead) {
                  e.preventDefault();
                  void write(n.id, href(n));
                } else onClose();
              }}
            >
              <Avatar name={n.username} src={n.avatarUrl} />
              <span>
                <span className="notification-message">
                  <strong>{n.displayName}</strong>{" "}
                  {activityText(n.kind, locale)}
                </span>
                <time dateTime={n.createdAt}>
                  {new Intl.DateTimeFormat(locale, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(n.createdAt))}
                </time>
              </span>
            </Link>
            {!n.isRead && (
              <button
                className="icon-button notification-read"
                disabled={busy}
                onClick={() => void write(n.id)}
                aria-label={message(
                  locale,
                  "Mark as read",
                  "Marcar como leída",
                )}
                title={message(locale, "Mark as read", "Marcar como leída")}
              >
                <Check size={17} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {data?.at(-1)?.nextCursor && (
        <button
          className="button button-outline notification-load-more"
          disabled={isValidating}
          onClick={() => void setSize(size + 1).catch(() => {})}
        >
          {message(locale, "Load more notifications", "Ver más notificaciones")}
        </button>
      )}
    </div>
  );
}
