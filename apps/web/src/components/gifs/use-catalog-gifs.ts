"use client";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { gifConfig, resolveGif, type CatalogGif } from "@/lib/giphy";
export function useCatalogGifs(ids: string[], enabled: boolean) {
  const idsKey = ids.join(",");
  const {
    data: config,
    error: configError,
    mutate,
  } = useSWR(enabled && ids.length ? "gif-config" : null, gifConfig, {
    shouldRetryOnError: false,
  });
  const [attempt, setAttempt] = useState(0),
    [result, setResult] = useState<{
      key: string;
      items: CatalogGif[];
      error?: unknown;
    }>({ key: "", items: [] });
  const key = idsKey + ":" + attempt;
  useEffect(() => {
    if (!enabled || !config?.enabled || !idsKey) return;
    const abort = new AbortController();
    void Promise.allSettled(
      idsKey
        .split(",")
        .map((id) => resolveGif(config, id, abort.signal, false)),
    ).then((results) => {
      if (abort.signal.aborted) return;
      const items = results.flatMap((r) =>
        r.status === "fulfilled" ? [r.value] : [],
      );
      const failure = results.find((r) => r.status === "rejected");
      setResult({
        key,
        items,
        error: failure?.status === "rejected" ? failure.reason : undefined,
      });
    });
    return () => abort.abort();
  }, [enabled, config, idsKey, key]);
  return {
    items: enabled && result.key === key ? result.items : [],
    error: configError ?? (result.key === key ? result.error : undefined),
    loading:
      enabled &&
      ids.length > 0 &&
      (!config || (config.enabled && result.key !== key)) &&
      !configError,
    unavailable: config && !config.enabled,
    retry: () => {
      setAttempt((n) => n + 1);
      void mutate().catch(() => {});
    },
  };
}
