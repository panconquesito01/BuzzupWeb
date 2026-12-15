"use client";
import { message, formatMessage } from "@/lib/i18n/messages";

import { useState } from "react";
import { MotionImage } from "./motion-image";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import type { Media, Locale } from "@/lib/api";
import { Sheet } from "@/components/ui";
import { useMediaNavigation } from "./use-media-navigation";
import { VideoPlayer } from "./video-player";
import { InlinePhotoCarousel } from "./inline-photo-carousel";
import { MediaOptions } from "./media-options";
export function MediaGallery({
  media,
  locale,
  download = false,
  presentation = "grid",
  onOpen,
  reel = false,
  permalink,
  initialIndex = 0,
  onIndexChange,
  autofocus = false,
}: {
  media: Media[];
  locale: Locale;
  download?: boolean;
  presentation?: "grid" | "stage";
  onOpen?: (index: number) => void;
  initialIndex?: number;
  onIndexChange?: (index: number) => void;
  autofocus?: boolean;
  reel?: boolean;
  permalink?: string;
}) {
  const [lightbox, setLightbox] = useState(false);
  const {
    index,
    select,
    stage: stageRef,
    keydown,
    down,
    up,
    cancel,
  } = useMediaNavigation(
    media.length,
    initialIndex,
    onIndexChange,
    (presentation === "stage" || lightbox) && autofocus,
  );
  const selected = media[Math.min(index, Math.max(0, media.length - 1))];
  if (!selected) return null;
  const image = (m: Media) => (
    <MotionImage src={m.url} width={m.width} height={m.height} alt={m.alt} />
  );
  function stage() {
    return (
      <div
        className={`media-stage ${selected.kind === "video" ? "stage-video" : ""} ${media.length > 1 ? "media-carousel" : ""}`}
        ref={stageRef}
        tabIndex={0}
        role="group"
        aria-label={message(locale, "Post files", "Archivos de la publicación")}
        onKeyDown={keydown}
      >
        <div
          className="media-stage-surface"
          onPointerDown={down}
          onPointerUp={up}
          onPointerCancel={cancel}
        >
          {selected.kind === "image" ||
          (selected.kind === "gif" && selected.url.includes("animated=1")) ? (
            <span className="media-stage-image" key={selected.id}>
              {image(selected)}
            </span>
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
            <>
              <button
                type="button"
                className="media-step media-step-prev"
                disabled={index === 0}
                onClick={() => select(index - 1)}
                aria-label={message(
                  locale,
                  "Previous file",
                  "Archivo anterior",
                )}
              >
                <ChevronLeft size={25} />
              </button>
              <button
                type="button"
                className="media-step media-step-next"
                disabled={index === media.length - 1}
                onClick={() => select(index + 1)}
                aria-label={message(locale, "Next file", "Archivo siguiente")}
              >
                <ChevronRight size={25} />
              </button>
            </>
          )}
        </div>
        {media.length > 1 && (
          <nav
            className="media-file-strip"
            aria-label={message(
              locale,
              "Post images",
              "Imágenes de la publicación",
            )}
          >
            <span className="media-file-count" role="status" aria-live="polite">
              {index + 1} / {media.length}
            </span>
            <div className="media-file-thumbnails">
              {media.map((m, i) => (
                <button
                  key={m.id}
                  type="button"
                  aria-current={index === i ? "true" : undefined}
                  aria-label={formatMessage(
                    locale,
                    "View file {0} of {1}",
                    "Ver archivo {0} de {1}",
                    [i + 1, media.length],
                  )}
                  onClick={() => select(i)}
                >
                  {m.kind === "image" || m.posterUrl ? (
                    <MotionImage
                      src={m.posterUrl ?? m.url}
                      width={60}
                      height={60}
                      alt=""
                    />
                  ) : (
                    <Play size={20} />
                  )}
                </button>
              ))}
            </div>
          </nav>
        )}
      </div>
    );
  }
  if (presentation === "stage") return stage();
  const single = media.length === 1 ? media[0] : null;
  const ratio =
    single && single.width > 0 && single.height > 0
      ? single.width / single.height
      : 16 / 9;
  return (
    <div
      className="media-gallery"
      data-single={!!single}
      style={
        single
          ? {
              width: `min(100%, calc(var(--media-height-limit, min(70svh, 640px)) * ${ratio}))`,
            }
          : undefined
      }
    >
      {media.length > 1 ? (
        <InlinePhotoCarousel
          media={media}
          index={index}
          onSelect={select}
          locale={locale}
          onOpen={() => {
            if (onOpen) onOpen(index);
            else setLightbox(true);
          }}
        />
      ) : (
        <div className={`media-grid media-count-${media.length}`}>
          {media.map((m, i) =>
            m.kind === "image" ||
            (m.kind === "gif" && m.url.includes("animated=1")) ? (
              <button
                type="button"
                key={m.id}
                onClick={() => {
                  if (onOpen) onOpen(i);
                  else {
                    select(i);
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
                <VideoPlayer
                  media={m}
                  locale={locale}
                  onOpen={
                    m.kind === "gif" && onOpen ? () => onOpen(i) : undefined
                  }
                />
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
                    onClick={() => onOpen?.(i)}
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
      )}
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
