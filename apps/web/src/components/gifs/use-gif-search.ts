"use client";
import { useEffect, useState } from "react";
import { searchGifs, type CatalogGif, type GifConfig } from "@/lib/giphy";
import type { Locale } from "@/lib/api";
type Result = {
  key: string;
  request: string;
  items: CatalogGif[];
  more: boolean;
  nextOffset: number;
  error?: unknown;
};
const empty: Result = {
  key: "",
  request: "",
  items: [],
  more: false,
  nextOffset: 0,
};
export function useGifSearch(
  open: boolean,
  config: GifConfig | undefined,
  locale: Locale,
) {
  const [query, setQuery] = useState("");
  const [request, setRequest] = useState({ key: "", offset: 0, attempt: 0 });
  const [result, setResult] = useState<Result>(empty);
  const term = query.trim(),
    key = locale + ":" + term;
  const offset = request.key === key ? request.offset : 0,
    attempt = request.key === key ? request.attempt : 0;
  const requestKey = key + ":" + offset + ":" + attempt;
  useEffect(() => {
    if (!open || !config?.enabled || !term) return;
    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        try {
          const data = await searchGifs(
            config,
            term,
            offset,
            locale,
            controller.signal,
          );
          if (!controller.signal.aborted)
            setResult((previous) => ({
              key,
              request: requestKey,
              items:
                offset && previous.key === key
                  ? [
                      ...new Map(
                        [...previous.items, ...data.items].map((g) => [
                          g.id,
                          g,
                        ]),
                      ).values(),
                    ]
                  : data.items,
              more: data.more,
              nextOffset: data.nextOffset,
            }));
        } catch (error) {
          if (!controller.signal.aborted)
            setResult((previous) => ({
              ...empty,
              ...(offset && previous.key === key ? previous : {}),
              key,
              request: requestKey,
              error,
            }));
        }
      },
      offset ? 0 : 300,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [config, key, locale, offset, open, requestKey, term]);
  const current = result.key === key;
  const loading = !!(
    open &&
    config?.enabled &&
    term &&
    result.request !== requestKey
  );
  function changeQuery(value: string) {
    setQuery(value);
    setRequest({ key: "", offset: 0, attempt: 0 });
  }
  function retry() {
    setRequest({ key, offset, attempt: attempt + 1 });
  }
  function loadMore() {
    if (!open || !config?.enabled || loading || !current || !result.more)
      return;
    setRequest({
      key,
      offset: result.nextOffset,
      attempt: offset === result.nextOffset ? attempt + 1 : 0,
    });
  }
  function reset() {
    setResult(empty);
    setRequest({ key: "", offset: 0, attempt: 0 });
  }
  return {
    query,
    term,
    changeQuery,
    loading,
    items: open && config?.enabled && current ? result.items : [],
    error: current && !loading ? result.error : undefined,
    more: !!(open && config?.enabled && current && result.more),
    loadMore,
    retry,
    reset,
    key,
  };
}
