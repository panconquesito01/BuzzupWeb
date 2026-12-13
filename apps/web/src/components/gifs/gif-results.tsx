"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { message } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/api";
import type { CatalogGif } from "@/lib/giphy";
function subscribe(listener: () => void) {
  const media = window.matchMedia("(max-width: 650px)");
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}
const mobile = () => window.matchMedia("(max-width: 650px)").matches;
function subscribeMotion(listener: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}
const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function GifPreview({ gif }: { gif: CatalogGif }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = video.current;
    if (element) {
      if (element.getAttribute("src") !== gif.url) element.src = gif.url;
      void element.play().catch(() => {});
    }
    return () => {
      element?.pause();
      element?.removeAttribute("src");
      element?.load();
    };
  }, [gif.url]);
  return (
    <video
      ref={video}
      className="gif-result-preview"
      src={gif.url}
      crossOrigin="anonymous"
      poster={gif.preview}
      autoPlay
      muted
      loop
      playsInline
      controls={false}
      aria-hidden="true"
    />
  );
}
export function GifResults({
  items,
  locale,
  onSelect,
  showTitles = true,
  disabled = false,
}: {
  items: CatalogGif[];
  locale: Locale;
  onSelect: (id: string) => void;
  showTitles?: boolean;
  disabled?: boolean;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const reduced = useSyncExternalStore(
    subscribeMotion,
    reducedMotion,
    () => true,
  );
  const small = useSyncExternalStore(subscribe, mobile, () => false),
    count = small ? 2 : 3;
  return (
    <div className="gif-results">
      {Array.from({ length: count }, (_, column) => (
        <div className="gif-result-column" key={column}>
          {items
            .filter((_, i) => i % count === column)
            .map((gif) => (
              <button
                type="button"
                key={gif.id}
                className="gif-result"
                disabled={disabled}
                aria-label={`${message(locale, "Choose GIF", "Elegir GIF")}: ${gif.title}`}
                title={showTitles ? gif.title : undefined}
                onMouseEnter={() => setPreview(gif.id)}
                onMouseLeave={() => setPreview(null)}
                onFocus={() => setPreview(gif.id)}
                onBlur={() => setPreview(null)}
                onClick={() => onSelect(gif.id)}
              >
                <Image
                  src={gif.preview}
                  width={gif.width}
                  height={gif.height}
                  alt=""
                  crossOrigin="anonymous"
                  unoptimized
                  style={{
                    aspectRatio: String(
                      Math.max(0.55, Math.min(1.8, gif.width / gif.height)),
                    ),
                  }}
                />
                {!reduced && preview === gif.id && <GifPreview gif={gif} />}
                {showTitles && <span>{gif.title}</span>}
              </button>
            ))}
        </div>
      ))}
    </div>
  );
}
