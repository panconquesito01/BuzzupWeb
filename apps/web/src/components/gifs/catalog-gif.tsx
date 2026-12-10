"use client";
import { useEffect, useState } from "react";
import useSWR from "swr";
import type { Locale } from "@/lib/api";
import { gifConfig, resolveGif, type CatalogGif as Gif } from "@/lib/giphy";
import { errorText } from "@/lib/copy";
import { VideoPlayer } from "@/components/media/video-player";
export function CatalogGif({ id, locale }: { id: string; locale: Locale }) {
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
    void resolveGif(config, id, controller.signal)
      .then((gif) => {
        if (!controller.signal.aborted) setState({ id, gif });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ id, error });
      });
    return () => controller.abort();
  }, [config, id]);
  const gif = state.id === id ? state.gif : undefined,
    error = configError ?? (state.id === id ? state.error : undefined);
  return (
    <div className="catalog-gif">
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
          {locale === "es"
            ? "GIF no disponible mientras se configura el servicio."
            : "GIF unavailable while the service is being configured."}
        </p>
      ) : (
        <p role="status">
          {locale === "es" ? "Cargando GIF…" : "Loading GIF…"}
        </p>
      )}
    </div>
  );
}
