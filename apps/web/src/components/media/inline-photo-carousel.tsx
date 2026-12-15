"use client";
import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MotionImage } from "./motion-image";
import type { Locale, Media } from "@/lib/api";
import { message, formatMessage } from "@/lib/i18n/messages";
export function InlinePhotoCarousel({
  media,
  index,
  onSelect,
  onOpen,
  locale,
}: {
  media: Media[];
  index: number;
  onSelect: (index: number) => void;
  onOpen: () => void;
  locale: Locale;
}) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null),
    swiped = useRef(false);
  const selected = media[index] ?? media[0];
  function move(step: number) {
    onSelect(Math.max(0, Math.min(media.length - 1, index + step)));
  }
  return (
    <div
      className="inline-photo-carousel"
      role="group"
      aria-label={message(locale, "Post images", "Imágenes de la publicación")}
      onKeyDown={(e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          e.stopPropagation();
          move(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div className="inline-photo-backdrop" aria-hidden="true">
        <MotionImage src={selected.posterUrl ?? selected.url} alt="" fill />
      </div>
      <div
        className="inline-photo-target"
        role="button"
        tabIndex={0}
        aria-label={formatMessage(
          locale,
          "Open image {0}",
          "Abrir imagen {0}",
          [index + 1],
        )}
        onPointerDown={(e) => {
          swiped.current = false;
          if (e.pointerType !== "mouse")
            start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
        }}
        onPointerUp={(e) => {
          const p = start.current;
          start.current = null;
          if (!p || p.id !== e.pointerId) return;
          const dx = e.clientX - p.x,
            dy = e.clientY - p.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            swiped.current = true;
            move(dx < 0 ? 1 : -1);
          }
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
        onClick={() => {
          if (swiped.current) {
            swiped.current = false;
            return;
          }
          onOpen();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen();
          }
        }}
      >
        <MotionImage
          src={selected.url}
          alt={selected.alt}
          width={selected.width}
          height={selected.height}
        />
      </div>
      <span className="inline-photo-count" role="status" aria-live="polite">
        {index + 1} / {media.length}
      </span>
      <button
        type="button"
        className="inline-photo-prev"
        disabled={index === 0}
        onClick={() => move(-1)}
        aria-label={message(locale, "Previous file", "Archivo anterior")}
      >
        <ChevronLeft size={21} />
      </button>
      <button
        type="button"
        className="inline-photo-next"
        disabled={index === media.length - 1}
        onClick={() => move(1)}
        aria-label={message(locale, "Next file", "Archivo siguiente")}
      >
        <ChevronRight size={21} />
      </button>
      <div className="inline-photo-dots">
        {media.map((m, i) => (
          <button
            type="button"
            key={m.id}
            aria-current={index === i ? "true" : undefined}
            aria-label={formatMessage(
              locale,
              "View file {0} of {1}",
              "Ver archivo {0} de {1}",
              [i + 1, media.length],
            )}
            onClick={() => onSelect(i)}
          >
            <span />
          </button>
        ))}
      </div>
    </div>
  );
}
