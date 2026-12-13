"use client";
import {
  useCallback,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
} from "react";
import { RotateCw, RotateCcw, Undo2, Check } from "lucide-react";
import type { Locale, Media } from "@/lib/api";
import { copy } from "@/lib/copy";
import { message } from "@/lib/i18n/messages";
import {
  clamp,
  originalPhotoEdit,
  photoGeometry,
  renderPhoto,
  type PhotoEdit,
} from "@/lib/photo-edit";
import { Sheet } from "@/components/ui";
import { SelectField } from "@/components/controls/select-field";
export function PhotoEditor({
  media,
  source,
  initial,
  locale,
  busy,
  error,
  onClose,
  onClosed,
  onApply,
}: {
  media: Media;
  source: string;
  initial: PhotoEdit;
  locale: Locale;
  busy: boolean;
  error: string;
  onClose: () => void;
  onClosed?: () => void;
  onApply: (blob: Blob, settings: PhotoEdit) => Promise<void>;
}) {
  const [edit, setEdit] = useState(initial),
    [size, setSize] = useState({ w: media.width, h: media.height }),
    [viewport, setViewport] = useState({ w: 560, h: 350 }),
    [loaded, setLoaded] = useState(false),
    [failed, setFailed] = useState(false),
    [rendering, setRendering] = useState(false),
    [localError, setLocalError] = useState(false);
  const image = useRef<HTMLImageElement>(null),
    drag = useRef<{
      id: number;
      x: number;
      y: number;
      px: number;
      py: number;
    } | null>(null);
  const disabled = busy || rendering,
    g = photoGeometry(size.w, size.h, viewport.w, viewport.h, edit);
  const measure = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0].contentRect;
      setViewport({ w: Math.max(1, rect.width), h: Math.max(1, rect.height) });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  function change(value: Partial<PhotoEdit>) {
    setLocalError(false);
    setEdit((e) => ({ ...e, ...value }));
  }
  function moveTo(x: number, y: number) {
    change({
      x: g.maxX ? clamp(x / g.maxX, -1, 1) : 0,
      y: g.maxY ? clamp(y / g.maxY, -1, 1) : 0,
    });
  }
  function pointer(e: PointerEvent<HTMLDivElement>) {
    if (disabled || !loaded || drag.current || e.button !== 0) return;
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      px: g.x,
      py: g.y,
    };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    moveTo(d.px + e.clientX - d.x, d.py + e.clientY - d.y);
  }
  function end(e: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id === e.pointerId) drag.current = null;
  }
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    if (
      disabled ||
      !loaded ||
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
    )
      return;
    e.preventDefault();
    const step = e.shiftKey ? 30 : 10;
    moveTo(
      g.x + (e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0),
      g.y + (e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0),
    );
  }
  async function apply() {
    if (disabled || !loaded || !image.current) return;
    setRendering(true);
    setLocalError(false);
    try {
      const blob = await renderPhoto(image.current, edit, g);
      await onApply(blob, edit);
    } catch {
      setLocalError(true);
    } finally {
      setRendering(false);
    }
  }
  return (
    <Sheet
      open
      onClosed={onClosed}
      layer={2}
      layout="photo"
      title={message(locale, "Edit photo", "Editar foto")}
      description={message(
        locale,
        "Crop and adjust your photo before publishing.",
        "Recorta y ajusta tu foto antes de publicarla.",
      )}
      closeLabel={copy(locale).close}
      onOpenChange={(open) => {
        if (!open && !disabled) onClose();
      }}
    >
      <div className="photo-editor-body">
        <div className="photo-editor-stage" ref={measure}>
          <div
            className="photo-crop-frame"
            style={{ width: g.frameW, height: g.frameH }}
            tabIndex={0}
            role="group"
            aria-label={message(locale, "Move photo", "Mover foto")}
            aria-describedby="photo-move-help"
            aria-disabled={disabled}
            onPointerDown={pointer}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
            onKeyDown={keys}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- Editable local/same-origin source needs natural pixels for canvas export. */}
            <img
              ref={image}
              src={source}
              alt={media.alt || ""}
              draggable={false}
              onLoad={(e) => {
                setSize({
                  w: e.currentTarget.naturalWidth,
                  h: e.currentTarget.naturalHeight,
                });
                setLoaded(true);
              }}
              onError={() => setFailed(true)}
              style={{
                width: size.w * g.scale,
                height: size.h * g.scale,
                transform: `translate(-50%,-50%) translate(${g.x}px,${g.y}px) rotate(${edit.angle}deg)`,
                filter: `brightness(${edit.brightness}%) contrast(${edit.contrast}%)`,
              }}
            />
            <span className="photo-crop-grid" aria-hidden="true" />
          </div>
          {!loaded && !failed && (
            <span className="photo-loading" role="status">
              {copy(locale).loading}…
            </span>
          )}
        </div>
        <p id="photo-move-help" className="form-help">
          {message(
            locale,
            "Drag the photo or use the arrow keys to frame it.",
            "Arrastra la foto o usa las flechas del teclado para encuadrarla.",
          )}
        </p>
        <div className="photo-editor-controls">
          <label>
            <span>{message(locale, "Aspect ratio", "Proporción")}</span>
            <SelectField
              value={edit.aspect}
              disabled={disabled}
              onValueChange={(v) =>
                change({ aspect: v as PhotoEdit["aspect"], x: 0, y: 0 })
              }
              aria-label={message(locale, "Aspect ratio", "Proporción")}
            >
              <option value="original">
                {message(locale, "Original", "Original")}
              </option>
              <option value="square">1:1</option>
              <option value="portrait">4:5</option>
              <option value="landscape">16:9</option>
            </SelectField>
          </label>
          <div className="photo-rotate">
            <button
              type="button"
              className="icon-button"
              disabled={disabled}
              aria-label={message(
                locale,
                "Rotate left",
                "Girar a la izquierda",
              )}
              onClick={() =>
                change({ angle: (edit.angle + 270) % 360, x: 0, y: 0 })
              }
            >
              <RotateCcw size={19} />
            </button>
            <button
              type="button"
              className="icon-button"
              disabled={disabled}
              aria-label={message(locale, "Rotate right", "Girar a la derecha")}
              onClick={() =>
                change({ angle: (edit.angle + 90) % 360, x: 0, y: 0 })
              }
            >
              <RotateCw size={19} />
            </button>
          </div>
          <label>
            <span>
              {message(locale, "Zoom", "Zoom")}{" "}
              <output>{edit.zoom.toFixed(1)}×</output>
            </span>
            <input
              type="range"
              aria-label={message(locale, "Zoom", "Zoom")}
              min="1"
              max="3"
              step="0.01"
              value={edit.zoom}
              disabled={disabled}
              onChange={(e) => change({ zoom: Number(e.target.value) })}
            />
          </label>
          <label>
            <span>
              {message(locale, "Brightness", "Brillo")}{" "}
              <output>{edit.brightness}%</output>
            </span>
            <input
              type="range"
              aria-label={message(locale, "Brightness", "Brillo")}
              min="60"
              max="140"
              value={edit.brightness}
              disabled={disabled}
              onChange={(e) => change({ brightness: Number(e.target.value) })}
            />
          </label>
          <label>
            <span>
              {message(locale, "Contrast", "Contraste")}{" "}
              <output>{edit.contrast}%</output>
            </span>
            <input
              type="range"
              aria-label={message(locale, "Contrast", "Contraste")}
              min="60"
              max="140"
              value={edit.contrast}
              disabled={disabled}
              onChange={(e) => change({ contrast: Number(e.target.value) })}
            />
          </label>
        </div>
      </div>
      <footer className="photo-editor-footer">
        {(failed || localError) && (
          <p role="alert" className="form-error">
            {message(
              locale,
              "We could not prepare this photo. Close the editor and try again.",
              "No pudimos preparar esta foto. Cierra el editor e inténtalo de nuevo.",
            )}
          </p>
        )}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <button
          type="button"
          className="button button-outline"
          disabled={disabled}
          onClick={() => setEdit({ ...originalPhotoEdit })}
        >
          <Undo2 size={16} />
          {message(locale, "Reset", "Restablecer")}
        </button>
        <button
          type="button"
          className="button button-outline"
          disabled={disabled}
          onClick={onClose}
        >
          {copy(locale).cancel}
        </button>
        <button
          type="button"
          className="button button-coral"
          disabled={disabled || !loaded || failed}
          onClick={() => void apply()}
        >
          <Check size={17} />
          {disabled
            ? copy(locale).loading
            : message(locale, "Apply changes", "Aplicar cambios")}
        </button>
      </footer>
    </Sheet>
  );
}
