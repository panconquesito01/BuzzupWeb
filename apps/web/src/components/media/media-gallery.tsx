"use client";
import { useState } from "react";
import Image from "next/image";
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
  const en = locale === "en",
    selected = media[Math.min(index, Math.max(0, media.length - 1))];
  if (!selected) return null;
  const image = (m: Media) => (
    <Image
      src={m.url}
      width={m.width}
      height={m.height}
      alt={m.alt}
      unoptimized
    />
  );
  function stage() {
    return (
      <div
        className={`media-stage ${selected.kind === "video" ? "stage-video" : ""}`}
      >
        {selected.kind === "image" ? (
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
            aria-label={en ? "Post images" : "Imágenes de la publicación"}
          >
            <button
              type="button"
              className="icon-button"
              disabled={index === 0}
              onClick={() => setIndex((i) => i - 1)}
              aria-label={en ? "Previous image" : "Imagen anterior"}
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
              aria-label={en ? "Next image" : "Imagen siguiente"}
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
          m.kind === "image" ? (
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
              aria-label={en ? `Open image ${i + 1}` : `Abrir imagen ${i + 1}`}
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
                  {en ? "Open video and comments" : "Abrir vídeo y comentarios"}
                </button>
              )}
            </div>
          ),
        )}
      </div>
      <Sheet
        open={lightbox}
        onOpenChange={setLightbox}
        title={en ? "Post image" : "Imagen de la publicación"}
        description={selected.alt || "BuzzUp"}
        closeLabel={en ? "Close" : "Cerrar"}
        wide
        layout="media"
      >
        {stage()}
      </Sheet>
    </div>
  );
}
