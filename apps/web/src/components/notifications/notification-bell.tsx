"use client";
import { useCallback, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { Bell } from "lucide-react";
import type { Locale } from "@/lib/api";
import { message } from "@/lib/i18n/messages";
import { Sheet } from "@/components/ui";
import { NotificationCenter } from "./notification-center";
import { activityPage } from "./activity";
import { useActivityRefresh } from "./use-activity-refresh";
import { useNotificationStream } from "./use-notification-stream";
export function NotificationBell({
  accountId,
  locale,
}: {
  accountId: string;
  locale: Locale;
}) {
  const [open, setOpen] = useState(false);
  const { mutate: globalMutate } = useSWRConfig();
  const { data, mutate } = useSWR(
    ["notification-summary", accountId],
    () => activityPage(),
    { shouldRetryOnError: false },
  );
  const { state, retry } = useNotificationStream(accountId);
  const refresh = useCallback(
    () => Promise.allSettled([mutate(), globalMutate("account")]),
    [mutate, globalMutate],
  );
  useActivityRefresh(accountId, refresh);
  const count = data?.unreadCount ?? 0;
  return (
    <>
      <button
        className="icon-button notification-bell"
        onClick={() => setOpen(true)}
        aria-label={`${message(locale, "Notifications", "Notificaciones")}${count ? ` (${count})` : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Bell size={20} />
        {count > 0 && (
          <span className="notification-badge" aria-hidden="true">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>
      <Sheet
        layout="notifications"
        open={open}
        onOpenChange={setOpen}
        title={message(locale, "Notifications", "Notificaciones")}
        description={message(
          locale,
          "Activity related to your account.",
          "Actividad relacionada con tu cuenta.",
        )}
        closeLabel={message(locale, "Close", "Cerrar")}
      >
        <NotificationCenter
          accountId={accountId}
          connection={state}
          onReconnect={retry}
          locale={locale}
          onClose={() => setOpen(false)}
        />
      </Sheet>
    </>
  );
}
