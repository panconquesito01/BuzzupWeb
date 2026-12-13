"use client";
import { message, formatMessage } from "@/lib/i18n/messages";
import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { GifResults } from "./gif-results";
import useSWR from "swr";
import { Search, X, ArrowDown, LoaderCircle } from "lucide-react";
import { gifConfig } from "@/lib/giphy";
import { errorText } from "@/lib/copy";
import type { Locale } from "@/lib/api";
import { useGifSearch } from "./use-gif-search";
export function GifPicker({
  locale,
  disabled,
  onSelect,
  compact = true,
}: {
  locale: Locale;
  disabled: boolean;
  onSelect: (id: string) => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const {
    data: config,
    error: configError,
    mutate,
  } = useSWR(open ? "gif-config" : null, gifConfig, {
    shouldRetryOnError: false,
  });
  const search = useGifSearch(open, config, locale);
  function changeOpen(value: boolean) {
    setOpen(value);
    if (!value) search.reset();
  }
  useEffect(() => {
    if (open && config?.enabled) input.current?.focus({ preventScroll: true });
  }, [open, config?.enabled]);
  const problem = configError ?? search.error;
  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className={
            compact
              ? "attachment-button gif-button"
              : "button button-outline button-small gif-button gif-button-labeled"
          }
          aria-label={message(locale, "Search GIFs", "Buscar GIF")}
          title={message(locale, "Search GIFs", "Buscar GIF")}
          disabled={disabled}
        >
          <span className="gif-format-mark" aria-hidden="true">
            GIF
          </span>
          {!compact && message(locale, "Search GIFs", "Buscar GIF")}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="gif-picker-overlay" />
        <Dialog.Content
          className="gif-picker-panel"
          onEscapeKeyDown={(e) => e.stopPropagation()}
          onOpenAutoFocus={(e) => {
            if (input.current && !input.current.disabled) {
              e.preventDefault();
              input.current.focus({ preventScroll: true });
            }
          }}
        >
          <header className="gif-picker-header">
            <div>
              <span className="gif-picker-badge" aria-hidden="true">
                GIF
              </span>
              <Dialog.Title>
                {message(locale, "Find a GIF", "Busca un GIF")}
              </Dialog.Title>
            </div>
            <Dialog.Close
              className="icon-button"
              aria-label={message(
                locale,
                "Close GIF search",
                "Cerrar búsqueda de GIF",
              )}
            >
              <X size={20} />
            </Dialog.Close>
          </header>
          <div className="gif-picker-search-area">
            <label className="gif-search">
              <Search size={19} aria-hidden="true" />
              <input
                ref={input}
                type="search"
                value={search.query}
                maxLength={50}
                disabled={!config?.enabled}
                aria-label={message(locale, "Search GIFs", "Buscar GIF")}
                placeholder={message(
                  locale,
                  "Happy, applause, thanks…",
                  "Feliz, aplausos, gracias…",
                )}
                onChange={(e) => search.changeQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.preventDefault();
                }}
              />
              {!!search.query && (
                <button
                  type="button"
                  className="gif-clear"
                  aria-label={message(
                    locale,
                    "Clear search",
                    "Limpiar búsqueda",
                  )}
                  onClick={() => {
                    search.changeQuery("");
                    input.current?.focus();
                  }}
                >
                  <X size={16} />
                </button>
              )}
            </label>
          </div>
          <div
            className="gif-picker-scroll"
            key={search.key}
            role="region"
            tabIndex={0}
            aria-label={message(locale, "GIF results", "Resultados de GIF")}
            aria-busy={search.loading}
          >
            {open && !config && !configError && (
              <p className="gif-picker-state" role="status">
                {message(
                  locale,
                  "Loading GIF search…",
                  "Preparando el buscador de GIF…",
                )}
              </p>
            )}
            {config && !config.enabled && (
              <p className="gif-picker-state" role="status">
                {message(
                  locale,
                  "GIF search is not configured yet. Please try again later.",
                  "El buscador de GIF todavía no está configurado. Inténtalo más tarde.",
                )}
              </p>
            )}
            {config?.enabled && !search.term && (
              <div className="gif-picker-welcome">
                <Search size={36} aria-hidden="true" />
                <h3>
                  {message(
                    locale,
                    "A GIF for every moment",
                    "Un GIF para cada momento",
                  )}
                </h3>
                <p>
                  {message(
                    locale,
                    "Search for a reaction or try an idea below.",
                    "Busca una reacción o prueba una de estas ideas.",
                  )}
                </p>
                <div className="gif-search-ideas">
                  {[
                    ["Happy", "Feliz"],
                    ["Applause", "Aplausos"],
                    ["Thanks", "Gracias"],
                    ["Surprised", "Sorpresa"],
                    ["Love", "Amor"],
                    ["Funny", "Divertido"],
                  ].map(([en, es]) => (
                    <button
                      key={en}
                      type="button"
                      onClick={() =>
                        search.changeQuery(message(locale, en, es))
                      }
                    >
                      {message(locale, en, es)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {!!search.items.length && (
              <>
                <div className="gif-results-meta">
                  <span role="status" aria-live="polite">
                    {formatMessage(
                      locale,
                      "{0} GIFs loaded",
                      "{0} GIF cargados",
                      [
                        new Intl.NumberFormat(locale).format(
                          search.items.length,
                        ),
                      ],
                    )}
                  </span>
                  {search.loading && (
                    <LoaderCircle
                      size={16}
                      className="gif-loading-icon"
                      aria-label={message(
                        locale,
                        "Searching GIFs…",
                        "Buscando GIF…",
                      )}
                    />
                  )}
                </div>
                <GifResults
                  items={search.items}
                  locale={locale}
                  onSelect={(id) => {
                    onSelect(id);
                    changeOpen(false);
                  }}
                />
              </>
            )}
            {config?.enabled &&
              !!search.term &&
              search.loading &&
              !search.items.length && (
                <div className="gif-loading-state">
                  <span className="sr-only" role="status">
                    {message(locale, "Searching GIFs…", "Buscando GIF…")}
                  </span>
                  <div className="gif-skeletons" aria-hidden="true">
                    {Array.from({ length: 9 }, (_, i) => (
                      <i key={i} />
                    ))}
                  </div>
                </div>
              )}
            {problem && (
              <div className="gif-picker-state">
                <p role="alert">{errorText(problem, locale)}</p>
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => {
                    if (configError) void mutate().catch(() => {});
                    else search.retry();
                  }}
                >
                  {message(locale, "Retry", "Reintentar")}
                </button>
              </div>
            )}
            {config?.enabled &&
              !!search.term &&
              !search.loading &&
              !problem &&
              !search.items.length && (
                <p className="gif-picker-state" role="status">
                  {message(
                    locale,
                    "No GIFs found. Try another word.",
                    "No encontramos GIF. Prueba con otra palabra.",
                  )}
                </p>
              )}
            {search.more && !problem && (
              <button
                type="button"
                className="gif-more"
                disabled={search.loading}
                onClick={search.loadMore}
              >
                {search.loading ? (
                  <LoaderCircle size={16} className="gif-loading-icon" />
                ) : (
                  <ArrowDown size={16} />
                )}{" "}
                {message(locale, "Load more", "Ver más")}
              </button>
            )}
          </div>
          <footer className="gif-picker-footer">
            <Dialog.Description>
              {message(
                locale,
                "Search and media load directly from GIPHY.",
                "La búsqueda y los archivos se cargan desde GIPHY.",
              )}
            </Dialog.Description>
            <a
              className="giphy-attribution"
              href="https://giphy.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Powered by GIPHY
            </a>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
