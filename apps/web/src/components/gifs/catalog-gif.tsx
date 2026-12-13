"use client";
import { message } from "@/lib/i18n/messages";

import { useEffect, useState } from "react";
import useSWR from "swr";
import type { Locale } from "@/lib/api";
import { gifConfig, resolveGif, type CatalogGif as Gif } from "@/lib/giphy";
import { errorText } from "@/lib/copy";
import { VideoPlayer } from "@/components/media/video-player";
export function CatalogGif({
  id,
  locale,
  presentation = "comment",
  onOpen,
}: {
  id: string;
  onOpen?: () => void;
  locale: Locale;
  presentation?: "post" | "comment" | "preview" | "stage";
}) {
  const { data: config, error: configError } = useSWR("gif-config", gifConfig, {
    shouldRetryOnError: false,
  });
  const [state, setState] = useState<{
    id: string;
    gif?: Gif;
    error?: unknown;
  }>({ id: "" });
  useEffect(() => {
    if (!config?.enabled) return;
    const controller = new AbortController();
    void resolveGif(config, id, controller.signal, presentation !== "preview")
      .then((gif) => {
        if (!controller.signal.aborted) setState({ id, gif });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ id, error });
      });
    return () => controller.abort();
  }, [config, id, presentation]);
  const gif = state.id === id ? state.gif : undefined,
    error = configError ?? (state.id === id ? state.error : undefined);
  return (
    <div
      className={`catalog-gif catalog-gif-${presentation}`}
      style={
        gif && presentation !== "stage"
          ? {
              width: Math.round(
                gif.width *
                  Math.min(
                    1,
                    (presentation === "post"
                      ? 640
                      : presentation === "comment"
                        ? 320
                        : 160) / gif.height,
                  ),
              ),
              maxWidth: "100%",
            }
          : undefined
      }
    >
      {gif ? (
        <>
          <VideoPlayer
            media={{
              id: `giphy:${id}`,
              kind: "gif",
              url: gif.url,
              posterUrl: gif.preview,
              width: gif.width,
              height: gif.height,
              duration: 0,
              alt: gif.title,
            }}
            locale={locale}
            onOpen={onOpen}
          />
          <a
            href={`https://giphy.com/gifs/${id}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            GIF · GIPHY
          </a>
        </>
      ) : error ? (
        <p role="status">{errorText(error, locale)}</p>
      ) : config && !config.enabled ? (
        <p role="status">
          {message(
            locale,
            "GIF unavailable while the service is being configured.",
            "GIF no disponible mientras se configura el servicio.",
          )}
        </p>
      ) : (
        <p role="status">{message(locale, "Loading GIF…", "Cargando GIF…")}</p>
      )}
    </div>
  );
}
