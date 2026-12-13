"use client";
import { message } from "@/lib/i18n/messages";

import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import Image from "next/image";
import useSWR from "swr";
import { Search, X } from "lucide-react";
import { gifConfig, searchGifs, type CatalogGif } from "@/lib/giphy";
import { errorText } from "@/lib/copy";
import type { Locale } from "@/lib/api";
export function GifPicker({
  locale,
  disabled,
  onSelect,
}: {
  locale: Locale;
  disabled: boolean;
  onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(0),
    [retry, setRetry] = useState(0);
  const {
    data: config,
    error: configError,
    mutate,
  } = useSWR(open ? "gif-config" : null, gifConfig, {
    shouldRetryOnError: false,
  });
  const [result, setResult] = useState<{
    key: string;
    query: string;
    items: CatalogGif[];
    more: boolean;
    error?: unknown;
  }>({ key: "", query: "", items: [], more: false });
  function changeOpen(value: boolean) {
    setOpen(value);
    if (!value) {
      setResult({ key: "", query: "", items: [], more: false });
      setPage(0);
    }
  }
  const term = query.trim(),
    key = `${locale}:${term}:${page}:${retry}`;
  useEffect(() => {
    if (!open || !config?.enabled || !term) return;
    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        try {
          const data = await searchGifs(
            config,
            term,
            page * 24,
            locale,
            controller.signal,
          );
          if (!controller.signal.aborted)
            setResult((previous) => ({
              key,
              query: term,
              items:
                page && previous.query === term
                  ? [
                      ...new Map(
                        [...previous.items, ...data.items].map((gif) => [
                          gif.id,
                          gif,
                        ]),
                      ).values(),
                    ]
                  : data.items,
              more: data.more,
            }));
        } catch (error) {
          if (!controller.signal.aborted)
            setResult({ key, query: term, items: [], more: false, error });
        }
      },
      term ? 300 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [config, key, locale, open, page, term]);
  const loading = !!term && !!config?.enabled && result.key !== key;
  return (
    <Dialog.Root open={open} onOpenChange={changeOpen} modal={false}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="attachment-button gif-button"
          aria-label={message(locale, "Search GIFs", "Buscar GIF")}
          title={message(locale, "Search GIFs", "Buscar GIF")}
          disabled={disabled}
        >
          <span aria-hidden="true">GIF</span>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content
          className="gif-picker-panel"
          onEscapeKeyDown={(event) => event.stopPropagation()}
        >
          <div className="gif-picker-heading">
            <Dialog.Title>
              {message(locale, "Find a GIF", "Busca un GIF")}
            </Dialog.Title>
            <Dialog.Close
              className="icon-button"
              aria-label={message(
                locale,
                "Close GIF search",
                "Cerrar búsqueda de GIF",
              )}
            >
              <X size={18} />
            </Dialog.Close>
          </div>
          <Dialog.Description>
            {message(
              locale,
              "Search and media load directly from GIPHY.",
              "La búsqueda y los archivos se cargan desde GIPHY.",
            )}
          </Dialog.Description>
          <label className="gif-search">
            <Search size={17} />
            <input
              type="search"
              value={query}
              maxLength={50}
              disabled={!config?.enabled}
              aria-label={message(locale, "Search GIFs", "Buscar GIF")}
              placeholder={message(
                locale,
                "Happy, applause, thanks…",
                "Feliz, aplausos, gracias…",
              )}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(0);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
              }}
            />
          </label>
          {config?.enabled && !term && (
            <p className="gif-picker-message">
              {message(
                locale,
                "Type a word to search GIPHY. BuzzUp trends are available in Popular GIFs in BuzzUp.",
                "Escribe una palabra para buscar en GIPHY. Las tendencias propias están en GIF populares en BuzzUp.",
              )}
            </p>
          )}
          {((!config && !configError) || loading) && (
            <p role="status">
              {message(locale, "Searching GIFs…", "Buscando GIF…")}
            </p>
          )}
          {config && !config.enabled && (
            <p className="gif-picker-message" role="status">
              {message(
                locale,
                "GIF search is not configured yet. Please try again later.",
                "El buscador de GIF todavía no está configurado. Inténtalo más tarde.",
              )}
            </p>
          )}
          {(configError || (result.key === key && result.error)) && (
            <div className="gif-picker-message">
              <p role="alert">
                {errorText(configError ?? result.error, locale)}
              </p>
              <button
                type="button"
                className="button button-outline"
                onClick={() => {
                  setRetry((n) => n + 1);
                  void mutate();
                }}
              >
                {message(locale, "Retry", "Reintentar")}
              </button>
            </div>
          )}
          {config?.enabled && !!term && !loading && !result.error && (
            <div className="gif-results">
              {result.items.map((gif) => (
                <button
                  type="button"
                  key={gif.id}
                  aria-label={`${message(locale, "Choose GIF", "Elegir GIF")}: ${gif.title}`}
                  onClick={() => {
                    onSelect(gif.id);
                    changeOpen(false);
                  }}
                >
                  <Image
                    src={gif.preview}
                    width={gif.width}
                    height={gif.height}
                    alt={gif.title}
                    crossOrigin="anonymous"
                    unoptimized
                  />
                  <span>{gif.title}</span>
                </button>
              ))}
              {!result.items.length && (
                <p>
                  {message(
                    locale,
                    "No GIFs found. Try another word.",
                    "No encontramos GIF. Prueba con otra palabra.",
                  )}
                </p>
              )}
            </div>
          )}
          {config?.enabled &&
            !!term &&
            !loading &&
            result.more &&
            !result.error && (
              <button
                type="button"
                className="gif-more"
                onClick={() => setPage((n) => n + 1)}
              >
                {message(locale, "Load more", "Ver más")}
              </button>
            )}
          <a
            className="giphy-attribution"
            href="https://giphy.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Powered by GIPHY
          </a>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
