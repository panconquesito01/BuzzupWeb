"use client";
import { useMemo, useSyncExternalStore } from "react";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const subscribe = (changed: () => void) => {
  window.addEventListener("hashchange", changed);
  return () => window.removeEventListener("hashchange", changed);
};
/**
 * Reads the account and code of an emailed link. They travel after "#", which
 * browsers never send to a server. Links sent before that change used "?".
 */
export function useAccountLink() {
  const raw = useSyncExternalStore(
    subscribe,
    () => (location.hash.length > 1 ? location.hash.slice(1) : location.search),
    () => null,
  );
  return useMemo(() => {
    const params = new URLSearchParams(raw ?? "");
    const id = params.get("accountId"),
      code = params.get("code");
    return {
      loading: raw === null,
      id,
      code,
      valid: !!id && uuid.test(id) && !!code && code.length <= 4096,
    };
  }, [raw]);
}
/** Removes the used code from the address bar and the browser history. */
export function clearAccountLink(locale: string) {
  window.history.replaceState(null, "", location.pathname + "?lang=" + locale);
}
