"use client";
import { useEffect, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { Bell } from "lucide-react";
import type { Locale } from "@/lib/api";
import { message } from "@/lib/i18n/messages";
import { Sheet } from "@/components/ui";
import { NotificationCenter } from "./notification-center";
import { activityPage } from "./activity";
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
    { shouldRetryOnError: false, refreshInterval: 30000 },
  );
  useEffect(() => {
    const refresh = () => {
      void mutate().catch(() => {});
      void globalMutate(
        (key) =>
          Array.isArray(key) &&
          key[0] === "notification-list" &&
          key[1] === accountId,
      ).catch(() => {});
    };
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("buzzup-activity")
        : null;
    if (channel)
      channel.onmessage = (e) => {
        if (e.data?.accountId === accountId) refresh();
      };
    window.addEventListener("buzzup-activity", refresh);
    return () => {
      channel?.close();
      window.removeEventListener("buzzup-activity", refresh);
    };
  }, [accountId, mutate, globalMutate]);
  const count = data?.unreadCount ?? 0;
  return (
    <>
      <button
        className="icon-button notification-bell"
        onClick={() => setOpen(true)}
        aria-label={`${message(locale, "Notifications", "Notificaciones")}${count ? ` (${count})` : ""}`}
        aria-haspopup="dialog"
      >
        <Bell size={20} />
        {count > 0 && (
          <span className="notification-badge" aria-hidden="true">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>
      <Sheet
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
          locale={locale}
          onClose={() => setOpen(false)}
        />
      </Sheet>
    </>
  );
}
