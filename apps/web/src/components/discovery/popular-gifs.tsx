"use client";
import { message } from "@/lib/i18n/messages";

import { useState } from "react";
import useSWR from "swr";
import { api, type Locale } from "@/lib/api";
import type { DiscoverySnapshot } from "@/lib/discovery";
import { CatalogGif } from "@/components/gifs/catalog-gif";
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
  const { data, error, mutate } = useSWR(
    open ? "discovery" : null,
    () => api<DiscoverySnapshot>("/discovery/trending"),
    { shouldRetryOnError: false },
  );
  return (
    <div className="popular-gifs">
      <button
        type="button"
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
          <p className="form-help">
            {message(
              locale,
              "Used in public BuzzUp posts and comments in the last 24 hours. Ranked by distinct authors, not GIPHY trends.",
              "Usados en publicaciones y comentarios públicos de BuzzUp durante las últimas 24 horas. Ordenados por autores distintos, no por tendencias de GIPHY.",
            )}
          </p>
          {error && (
            <p role="alert">
              {errorText(error, locale)}{" "}
              <button type="button" onClick={() => void mutate()}>
                {copy(locale).retry}
              </button>
            </p>
          )}
          {!error && !data && <p role="status">{copy(locale).loading}…</p>}
          {data?.gifs.length === 0 && (
            <p className="muted">
              {message(
                locale,
                "No public GIF activity yet. You can search GIPHY to choose the first one.",
                "Aún no hay actividad pública con GIF. Puedes buscar en GIPHY y elegir el primero.",
              )}
            </p>
          )}
          {!!data?.gifs.length && (
            <div className="popular-gif-grid">
              {data.gifs.map((g) => (
                <div key={g.id}>
                  <CatalogGif
                    id={g.id}
                    locale={locale}
                    presentation="preview"
                  />
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      onSelect(g.id);
                      setOpen(false);
                    }}
                  >
                    {message(locale, "Use GIF", "Usar GIF")} · {g.uses}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
