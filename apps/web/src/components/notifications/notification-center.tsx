"use client";
import { useCallback, useRef, useState, useId } from "react";
import useSWRInfinite from "swr/infinite";
import { useSWRConfig } from "swr";
import {
  Bell,
  Check,
  CheckCheck,
  Heart,
  LoaderCircle,
  MessageCircle,
  Repeat2,
  Settings,
  UserPlus,
} from "lucide-react";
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
import { useActivityRefresh } from "./use-activity-refresh";
import type { ConnectionState } from "./use-notification-stream";

export function NotificationCenter({
  accountId,
  locale,
  onClose,
  connection,
  onReconnect,
}: {
  accountId: string;
  locale: Locale;
  onClose: () => void;
  connection: ConnectionState;
  onReconnect: () => void;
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
      <div className="notification-connection" data-state={connection}>
        <span role="status">
          <i aria-hidden="true" />
          {connection === "live"
            ? message(locale, "Live updates", "En tiempo real")
            : connection === "connecting"
              ? message(locale, "Connecting…", "Conectando…")
              : connection === "offline"
                ? message(
                    locale,
                    "Offline. Reconnect to receive updates.",
                    "Sin conexión. Reconéctate para recibir novedades.",
                  )
                : message(
                    locale,
                    "Reconnecting. Your notifications are saved.",
                    "Reconectando. Tus notificaciones están guardadas.",
                  )}
        </span>
        {(connection === "reconnecting" || connection === "offline") && (
          <button onClick={onReconnect}>{copy(locale).retry}</button>
        )}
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
  const root = useRef<HTMLDivElement>(null);
  const { mutate: globalMutate } = useSWRConfig();
  const [pending, setPending] = useState<string | null>(null),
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
      { shouldRetryOnError: false, revalidateAll: true },
    );
  const refresh = useCallback(() => mutate(), [mutate]);
  useActivityRefresh(accountId, refresh);
  const items = [
    ...new Map(
      (data?.flatMap((p) => p.items) ?? []).map((n) => [n.id, n]),
    ).values(),
  ];
  const busy = pending !== null;
  async function write(id?: string, href?: string) {
    if (lock.current) return;
    const focused = document.activeElement;
    lock.current = true;
    setPending(id ?? "all");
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
      setPending(null);
      // The unread filter can remove the focused row. Keep keyboard users in the panel.
      if (
        !href &&
        root.current &&
        focused instanceof HTMLElement &&
        (!focused.isConnected || focused.matches(":disabled")) &&
        (document.activeElement === document.body ||
          document.activeElement === focused)
      )
        root.current.focus({ preventScroll: true });
    }
  }
  function href(n: Activity) {
    return n.postId
      ? `/post/${n.postId}${n.commentId ? `?comment=${n.commentId}` : ""}`
      : `/u/${n.username}`;
  }
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return (
    <div
      className="notification-results"
      ref={root}
      tabIndex={-1}
      aria-busy={isLoading}
    >
      <div className="notification-list-tools">
        <button
          className="notification-read-all"
          disabled={busy || !data?.[0]?.unreadCount}
          onClick={() => void write()}
        >
          {pending === "all" ? (
            <LoaderCircle
              className="notification-spinner"
              size={17}
              aria-hidden="true"
            />
          ) : (
            <CheckCheck size={17} aria-hidden="true" />
          )}
          {message(locale, "Mark all as read", "Marcar todas como leídas")}
        </button>
      </div>
      <div
        className="notification-scroll"
        tabIndex={0}
        aria-label={message(locale, "Notifications", "Notificaciones")}
      >
        {isLoading && (
          <div className="notification-empty" role="status">
            <LoaderCircle
              className="notification-spinner"
              size={26}
              aria-hidden="true"
            />
            {copy(locale).loading}…
          </div>
        )}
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
          <p className="form-error notification-failure" role="alert">
            {failure}
          </p>
        )}
        {!isLoading && !error && !items.length && (
          <div className="notification-empty">
            <span className="notification-empty-symbol">
              <Bell size={28} aria-hidden="true" />
            </span>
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
          {items.map((n) => {
            const Icon =
              n.kind === "Follow"
                ? UserPlus
                : n.kind === "Repost"
                  ? Repeat2
                  : n.kind === "PostLike" || n.kind === "CommentLike"
                    ? Heart
                    : MessageCircle;
            return (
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
                  <span className="notification-actor">
                    <Avatar name={n.username} src={n.avatarUrl} />
                    <span className="notification-kind" aria-hidden="true">
                      <Icon size={12} />
                    </span>
                  </span>
                  <span className="notification-content">
                    <span className="notification-message">
                      <strong>{n.displayName}</strong>{" "}
                      {activityText(n.kind, locale)}
                    </span>
                    <time dateTime={n.createdAt}>
                      {date.format(new Date(n.createdAt))}
                    </time>
                  </span>
                </Link>
                <button
                  className="icon-button notification-read"
                  disabled={busy || n.isRead}
                  onClick={() => void write(n.id)}
                  aria-label={
                    n.isRead
                      ? message(locale, "Read", "Leída")
                      : message(locale, "Mark as read", "Marcar como leída")
                  }
                  title={
                    n.isRead
                      ? message(locale, "Read", "Leída")
                      : message(locale, "Mark as read", "Marcar como leída")
                  }
                >
                  {pending === n.id ? (
                    <LoaderCircle className="notification-spinner" size={17} />
                  ) : n.isRead ? (
                    <CheckCheck size={17} />
                  ) : (
                    <Check size={17} />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {data?.at(-1)?.nextCursor && (
          <button
            className="button button-outline notification-load-more"
            disabled={isValidating || busy}
            onClick={() => void setSize(size + 1).catch(() => {})}
          >
            {isValidating
              ? copy(locale).loading + "…"
              : message(
                  locale,
                  "Load more notifications",
                  "Ver más notificaciones",
                )}
          </button>
        )}
      </div>
    </div>
  );
}
