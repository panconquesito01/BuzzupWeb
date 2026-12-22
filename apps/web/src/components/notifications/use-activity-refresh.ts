"use client";
import { useEffect } from "react";

// Event-driven snapshots: immediate after idle, coalesced during sustained activity.
// A signal received during a request always schedules a subsequent snapshot.
export function useActivityRefresh(
  accountId: string,
  refresh: () => Promise<unknown>,
) {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let running = false,
      pending = false,
      disposed = false,
      lastStarted = 0;
    function schedule() {
      if (disposed || running || timer !== undefined) return;
      timer = setTimeout(
        flush,
        Math.max(60, 1000 - (Date.now() - lastStarted)),
      );
    }
    async function flush() {
      timer = undefined;
      if (disposed) return;
      pending = false;
      running = true;
      lastStarted = Date.now();
      try {
        await refresh();
      } catch {
        /* The snapshot component displays errors. */
      } finally {
        running = false;
        if (pending) schedule();
      }
    }
    const changed = (event: Event) => {
      if (
        (event as CustomEvent<{ accountId: string }>).detail?.accountId !==
        accountId
      )
        return;
      pending = true;
      schedule();
    };
    window.addEventListener("buzzup-activity", changed);
    return () => {
      disposed = true;
      clearTimeout(timer);
      window.removeEventListener("buzzup-activity", changed);
    };
  }, [accountId, refresh]);
}
