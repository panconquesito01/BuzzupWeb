"use client";
import { message, formatMessage } from "@/lib/i18n/messages";

import { useState } from "react";
import { MotionImage } from "./motion-image";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import type { Media, Locale } from "@/lib/api";
import { Sheet } from "@/components/ui";
import { VideoPlayer } from "./video-player";
import { MediaOptions } from "./media-options";
export function MediaGallery({
  media,
  locale,
  download = false,
  presentation = "grid",
  onOpen,
  reel = false,
  permalink,
}: {
  media: Media[];
  locale: Locale;
  download?: boolean;
  presentation?: "grid" | "stage";
  onOpen?: () => void;
  reel?: boolean;
  permalink?: string;
}) {
  const [index, setIndex] = useState(0),
    [lightbox, setLightbox] = useState(false);
  const selected = media[Math.min(index, Math.max(0, media.length - 1))];
  if (!selected) return null;
  const image = (m: Media) => (
    <MotionImage src={m.url} width={m.width} height={m.height} alt={m.alt} />
  );
  function stage() {
    return (
      <div
        className={`media-stage ${selected.kind === "video" ? "stage-video" : ""}`}
      >
        {selected.kind === "image" ||
        (selected.kind === "gif" && selected.url.includes("animated=1")) ? (
          image(selected)
        ) : (
          <VideoPlayer
            key={selected.id}
            media={selected}
            locale={locale}
            reel={reel}
          />
        )}
        <MediaOptions
          media={selected}
          locale={locale}
          download={download}
          permalink={permalink}
        />
        {media.length > 1 && (
          <nav
            className="media-pagination"
            aria-label={message(
              locale,
              "Post images",
              "Imágenes de la publicación",
            )}
          >
            <button
              type="button"
              className="icon-button"
              disabled={index === 0}
              onClick={() => setIndex((i) => i - 1)}
              aria-label={message(locale, "Previous image", "Imagen anterior")}
            >
              <ChevronLeft size={21} />
            </button>
            <span>
              {index + 1} / {media.length}
            </span>
            <button
              type="button"
              className="icon-button"
              disabled={index >= media.length - 1}
              onClick={() => setIndex((i) => i + 1)}
              aria-label={message(locale, "Next image", "Imagen siguiente")}
            >
              <ChevronRight size={21} />
            </button>
          </nav>
        )}
      </div>
    );
  }
  if (presentation === "stage") return stage();
  return (
    <div className="media-gallery">
      <div className={`media-grid media-count-${media.length}`}>
        {media.map((m, i) =>
          m.kind === "image" ||
          (m.kind === "gif" && m.url.includes("animated=1")) ? (
            <button
              type="button"
              key={m.id}
              onClick={() => {
                if (onOpen) onOpen();
                else {
                  setIndex(i);
                  setLightbox(true);
                }
              }}
              aria-label={formatMessage(
                locale,
                "Open image {0}",
                "Abrir imagen {0}",
                [i + 1],
              )}
            >
              {image(m)}
            </button>
          ) : (
            <div
              className={`post-video ${m.kind === "gif" ? "comment-gif" : ""}`}
              key={m.id}
            >
              <VideoPlayer media={m} locale={locale} />
              <MediaOptions
                media={m}
                locale={locale}
                download={download}
                permalink={permalink}
              />
              {onOpen && (
                <button
                  type="button"
                  className="video-discussion-link"
                  onClick={onOpen}
                >
                  <Play size={15} />
                  {message(
                    locale,
                    "Open video and comments",
                    "Abrir vídeo y comentarios",
                  )}
                </button>
              )}
            </div>
          ),
        )}
      </div>
      <Sheet
        open={lightbox}
        onOpenChange={setLightbox}
        title={message(locale, "Post image", "Imagen de la publicación")}
        description={selected.alt || "BuzzUp"}
        closeLabel={message(locale, "Close", "Cerrar")}
        wide
        layout="media"
      >
        {stage()}
      </Sheet>
    </div>
  );
}
