"use client";
import { message } from "@/lib/i18n/messages";

import { useRef, useState } from "react";
import useSWR from "swr";
import { api, type Locale } from "@/lib/api";
import type { DiscoverySnapshot } from "@/lib/discovery";
import { GifResults } from "@/components/gifs/gif-results";
import { useCatalogGifs } from "@/components/gifs/use-catalog-gifs";
import { copy, errorText } from "@/lib/copy";
export function PopularGifs({
  locale,
  disabled,
  onSelect,
}: {
  locale: Locale;
  disabled: boolean;
  onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { data, error, mutate } = useSWR(
    open ? "discovery" : null,
    () => api<DiscoverySnapshot>("/discovery/trending"),
    { shouldRetryOnError: false },
  );
  const catalog = useCatalogGifs(data?.gifs.map((g) => g.id) ?? [], open);
  const problem = error ?? catalog.error;
  return (
    <div className="popular-gifs">
      <button
        type="button"
        ref={trigger}
        className="button button-outline button-small"
        disabled={disabled}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {message(locale, "Popular GIFs in BuzzUp", "GIF populares en BuzzUp")}
      </button>
      {open && (
        <section
          aria-label={message(
            locale,
            "Popular GIFs in BuzzUp",
            "GIF populares en BuzzUp",
          )}
        >
          <p className="sr-only">
            {message(
              locale,
              "Used in public BuzzUp posts and comments in the last 24 hours. Ranked by distinct authors, not GIPHY trends.",
              "Usados en publicaciones y comentarios públicos de BuzzUp durante las últimas 24 horas. Ordenados por autores distintos, no por tendencias de GIPHY.",
            )}
          </p>
          {problem && (
            <p role="alert">
              {errorText(problem, locale)}{" "}
              <button
                type="button"
                onClick={() => {
                  catalog.retry();
                  void mutate().catch(() => {});
                }}
              >
                {copy(locale).retry}
              </button>
            </p>
          )}
          {!problem && (!data || catalog.loading) && (
            <p role="status">{copy(locale).loading}…</p>
          )}
          {catalog.unavailable && (
            <p role="status">
              {message(
                locale,
                "GIF unavailable while the service is being configured.",
                "GIF no disponible mientras se configura el servicio.",
              )}
            </p>
          )}
          {data?.gifs.length === 0 && (
            <p className="muted">
              {message(
                locale,
                "No public GIF activity yet. You can search GIPHY to choose the first one.",
                "Aún no hay actividad pública con GIF. Puedes buscar en GIPHY y elegir el primero.",
              )}
            </p>
          )}
          {!!catalog.items.length && (
            <>
              <div className="popular-gif-grid">
                <GifResults
                  items={catalog.items}
                  locale={locale}
                  showTitles={false}
                  disabled={disabled}
                  onSelect={(id) => {
                    onSelect(id);
                    setOpen(false);
                    trigger.current?.focus();
                  }}
                />
              </div>
              <a
                className="popular-giphy-attribution"
                href="https://giphy.com/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Powered by GIPHY
              </a>
            </>
          )}
        </section>
      )}
    </div>
  );
}
