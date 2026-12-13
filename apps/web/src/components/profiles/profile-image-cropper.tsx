"use client";
import { message } from "@/lib/i18n/messages";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
} from "react";
import { Move, Minus, Plus, RotateCcw, ArrowLeft } from "lucide-react";
import type { ImageCrop } from "@/lib/image-crop";
import type { Locale } from "@/lib/api";
export function ProfileImageCropper({
  file,
  url,
  cover,
  locale,
  busy,
  error,
  onApply,
  onCancel,
}: {
  file: File;
  url: string;
  cover: boolean;
  locale: Locale;
  busy: boolean;
  error: string;
  onApply: (crop: ImageCrop) => void;
  onCancel: () => void;
}) {
  const stage = useRef<HTMLDivElement>(null),
    drag = useRef<{
      x: number;
      y: number;
      panX: number;
      panY: number;
      id: number;
    } | null>(null);
  const [imageError, setImageError] = useState("");
  const [size, setSize] = useState({ w: 1, h: 1 }),
    [width, setWidth] = useState(360),
    [zoom, setZoom] = useState(1),
    [pan, setPan] = useState({ x: 0, y: 0 }),
    [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) =>
      setWidth(entries[0].contentRect.width),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const cropW = cover ? Math.min(650, width - 32) : Math.min(290, width - 40),
    cropH = cover ? cropW / 3 : cropW,
    scale = Math.max(cropW / size.w, cropH / size.h) * zoom;
  const maxX = Math.max(0, (size.w * scale - cropW) / 2),
    maxY = Math.max(0, (size.h * scale - cropH) / 2),
    x = Math.max(-maxX, Math.min(maxX, pan.x)),
    y = Math.max(-maxY, Math.min(maxY, pan.y));
  function pointer(event: PointerEvent<HTMLDivElement>) {
    if (busy || !loaded || drag.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      panX: x,
      panY: y,
      id: event.pointerId,
    };
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || drag.current.id !== event.pointerId) return;
    setPan({
      x: Math.max(
        -maxX,
        Math.min(maxX, drag.current.panX + event.clientX - drag.current.x),
      ),
      y: Math.max(
        -maxY,
        Math.min(maxY, drag.current.panY + event.clientY - drag.current.y),
      ),
    });
  }
  function keys(event: KeyboardEvent<HTMLDivElement>) {
    if (
      busy ||
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)
    )
      return;
    event.preventDefault();
    const step = event.shiftKey ? 30 : 10;
    setPan({
      x: Math.max(
        -maxX,
        Math.min(
          maxX,
          x +
            (event.key === "ArrowLeft"
              ? -step
              : event.key === "ArrowRight"
                ? step
                : 0),
        ),
      ),
      y: Math.max(
        -maxY,
        Math.min(
          maxY,
          y +
            (event.key === "ArrowUp"
              ? -step
              : event.key === "ArrowDown"
                ? step
                : 0),
        ),
      ),
    });
  }
  function apply() {
    onApply({
      x: Math.max(0, (size.w / 2 - x / scale - cropW / scale / 2) / size.w),
      y: Math.max(0, (size.h / 2 - y / scale - cropH / scale / 2) / size.h),
      width: cropW / scale / size.w,
      height: cropH / scale / size.h,
    });
  }
  return (
    <section className="profile-cropper" aria-busy={busy}>
      <div className="crop-heading">
        <button
          type="button"
          className="icon-button"
          aria-label={message(locale, "Back to profile", "Volver al perfil")}
          onClick={onCancel}
          disabled={busy}
        >
          <ArrowLeft size={21} />
        </button>
        <div>
          <h3>
            {cover
              ? message(locale, "Frame your cover", "Encuadra tu portada")
              : message(
                  locale,
                  "Find your best angle",
                  "Elige tu mejor encuadre",
                )}
          </h3>
          <p>
            {cover ? "1500 × 500 px · 3:1" : "512 × 512 px · 1:1"}
            {file.type === "image/gif" ? " · GIF" : ""}
          </p>
        </div>
      </div>
      <div
        ref={stage}
        className="crop-stage"
        role="group"
        tabIndex={busy ? -1 : 0}
        aria-label={message(
          locale,
          "Drag to position the image. Arrow keys also move it.",
          "Arrastra para colocar la imagen. También puedes usar las flechas.",
        )}
        onKeyDown={keys}
        onPointerDown={pointer}
        onPointerMove={move}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- Local crop surface uses the uploaded file and its natural dimensions. */}
        <img
          src={url}
          alt={message(locale, "Crop preview", "Vista previa del recorte")}
          width={size.w}
          height={size.h}
          draggable={false}
          onError={() =>
            setImageError(
              message(
                locale,
                "We could not open this image. Go back and choose another file.",
                "No pudimos abrir esta imagen. Vuelve atrás y elige otro archivo.",
              ),
            )
          }
          onLoad={(e) => {
            setSize({
              w: e.currentTarget.naturalWidth,
              h: e.currentTarget.naturalHeight,
            });
            setLoaded(true);
          }}
          style={{
            position: "absolute",
            width: size.w * scale,
            height: size.h * scale,
            left: `calc(50% + ${x - (size.w * scale) / 2}px)`,
            top: `calc(50% + ${y - (size.h * scale) / 2}px)`,
            maxWidth: "none",
          }}
        />
        <div
          className={`crop-mask ${cover ? "crop-cover" : "crop-avatar"}`}
          style={{ width: cropW, height: cropH }}
        >
          <span />
          <span />
        </div>
      </div>
      <p className="crop-instruction">
        <Move size={16} />
        {message(
          locale,
          "Drag to move · use the slider to zoom",
          "Arrastra para mover · usa el control para acercar",
        )}
      </p>
      <div className="crop-zoom">
        <Minus size={17} />
        <input
          type="range"
          min="1"
          max="3"
          step=".01"
          value={zoom}
          disabled={busy}
          aria-label={message(locale, "Image zoom", "Zoom de la imagen")}
          onChange={(e) => setZoom(Number(e.target.value))}
        />
        <Plus size={17} />
        <button
          type="button"
          className="icon-button"
          aria-label={message(locale, "Reset crop", "Restablecer recorte")}
          disabled={busy}
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
        >
          <RotateCcw size={17} />
        </button>
      </div>
      {file.type === "image/gif" && (
        <p className="form-help">
          {message(
            locale,
            "Your GIF keeps its animation. Reduced motion displays a still frame.",
            "Tu GIF conserva la animación. Con movimiento reducido se muestra una imagen fija.",
          )}
        </p>
      )}
      {imageError && (
        <p className="form-error" role="alert">
          {imageError}
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="profile-editor-actions">
        <button
          type="button"
          className="button button-outline"
          onClick={onCancel}
          disabled={busy}
        >
          {message(locale, "Cancel", "Cancelar")}
        </button>
        <button
          type="button"
          className="button button-ink"
          onClick={apply}
          disabled={busy || !loaded}
        >
          {busy
            ? message(locale, "Preparing…", "Preparando…")
            : message(locale, "Use this crop", "Usar este recorte")}
        </button>
      </div>
    </section>
  );
}
