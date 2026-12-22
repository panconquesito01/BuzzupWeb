"use client";
import { useCallback, useEffect, useState } from "react";
import { useSWRConfig } from "swr";
import { dispatchActivity } from "./activity";
export type ConnectionState =
  "connecting" | "live" | "reconnecting" | "offline";

export function useNotificationStream(accountId: string) {
  const [state, setState] = useState<ConnectionState>("connecting");
  const [attempt, setAttempt] = useState(0);
  const { mutate } = useSWRConfig();
  const retry = useCallback(() => {
    setState("connecting");
    setAttempt((n) => n + 1);
  }, []);
  useEffect(() => {
    let source: EventSource | undefined;
    let ended = false;
    let failures = 0;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const open = () => {
      if (ended) return;
      clearTimeout(retryTimer);
      source?.close();
      const stream = new EventSource("/api/v1/me/notifications/events");
      source = stream;
      const changed = () => {
        failures = 0;
        setState("live");
        dispatchActivity(accountId);
      };
      stream.addEventListener("ready", changed);
      stream.addEventListener("changed", changed);
      stream.addEventListener("reconnecting", () => setState("reconnecting"));
      stream.addEventListener("session-ended", () => {
        setState("reconnecting");
        ended = true;
        clearTimeout(retryTimer);
        stream.close();
        void mutate("account").catch(() => {});
      });
      stream.onerror = () => {
        if (ended || source !== stream) return;
        setState(navigator.onLine ? "reconnecting" : "offline");
        // A 401 cannot be inspected through EventSource. Recheck the cookie session.
        void mutate("account").catch(() => {});
        // Non-200 responses can permanently close native EventSource. Retry
        // these separately; CONNECTING already has a browser-managed retry.
        if (stream.readyState === EventSource.CLOSED && navigator.onLine) {
          failures = Math.min(failures + 1, 4);
          retryTimer = setTimeout(
            open,
            Math.min(15000, 2000 * 2 ** (failures - 1)),
          );
        }
      };
    };
    const online = () => {
      setState("connecting");
      open();
    };
    const offline = () => setState("offline");
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("buzzup-activity")
        : null;
    if (channel)
      channel.onmessage = (event) => {
        if (event.data?.accountId === accountId) dispatchActivity(accountId);
      };
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    open();
    return () => {
      ended = true;
      clearTimeout(retryTimer);
      source?.close();
      channel?.close();
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
    };
  }, [accountId, attempt, mutate]);
  return { state, retry };
}
