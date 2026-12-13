"use client";
import { message, formatMessage } from "@/lib/i18n/messages";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, X, Film, SlidersHorizontal } from "lucide-react";
import { type Locale, type Media } from "@/lib/api";
import { errorText } from "@/lib/copy";
import { uploadMedia } from "@/lib/media-upload";
import { usePhotoEditor } from "./use-photo-editor";
import { PhotoEditor } from "./photo-editor";

export function MediaUploader({
  locale,
  purpose = "Post",
  media,
  onChange,
  onBusyChange,
  max = 4,
  disabled = false,
  compact = false,
}: {
  locale: Locale;
  purpose?: "Post" | "Avatar" | "Cover" | "Comment";
  media: Media[];
  onChange: (items: Media[]) => void;
  onBusyChange: (busy: boolean) => void;
  max?: number;
  disabled?: boolean;
  compact?: boolean;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const photo = usePhotoEditor({
    media,
    purpose,
    locale,
    onChange,
    onBusyChange,
  });
  const container = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null),
    abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  const stillOnly = purpose === "Avatar" || purpose === "Cover";
  const full = media.length >= max || media.some((m) => m.kind !== "image");
  async function select(files: FileList | null) {
    if (!files?.length || busy || !!photo.active || disabled) return;
    const picked = [...files];
    if (media.length + picked.length > max) {
      setError(
        formatMessage(
          locale,
          "Choose up to {0} files.",
          "Elige hasta {0} archivos.",
          [max],
        ),
      );
      return;
    }
    const kinds = [
      ...media.map((m) => m.kind),
      ...picked.map((f) =>
        f.type === "image/gif"
          ? "gif"
          : f.type.startsWith("video/")
            ? "video"
            : "image",
      ),
    ];
    if (kinds.some((k) => k !== "image") && kinds.length > 1) {
      setError(
        message(
          locale,
          "Choose up to four images, one video or one GIF.",
          "Elige hasta cuatro imágenes, un vídeo o un GIF.",
        ),
      );
      return;
    }
    setBusy(true);
    onBusyChange(true);
    setError("");
    abort.current = new AbortController();
    const next = [...media];
    try {
      for (const file of picked) {
        if (file.size > (file.type.startsWith("video/") ? 50 : 8) * 1024 * 1024)
          throw new Error(
            message(
              locale,
              "This file is too large. Images/GIF: 8 MB; videos: 50 MB.",
              "El archivo supera el tamaño permitido. Imágenes/GIF: 8 MB; vídeos: 50 MB.",
            ),
          );
        const uploaded = await uploadMedia(file, purpose, abort.current.signal);
        photo.remember(uploaded, file);
        next.push(uploaded);
        onChange([...next]);
      }
    } catch (e) {
      if (!abort.current.signal.aborted)
        setError(
          stillOnly &&
            e &&
            typeof e === "object" &&
            "code" in e &&
            e.code === "media_invalid"
            ? message(
                locale,
                "Choose a valid JPEG, PNG or WebP image, up to 8 MB.",
                "Elige una imagen JPEG, PNG o WebP válida, de hasta 8 MB.",
              )
            : e instanceof Error && !("code" in e)
              ? e.message
              : errorText(e, locale),
        );
    } finally {
      setBusy(false);
      onBusyChange(false);
      if (input.current) input.current.value = "";
    }
  }
  const blocked = busy || !!photo.active || disabled || full;
  const label =
    purpose === "Avatar"
      ? message(locale, "Choose profile photo", "Elegir foto de perfil")
      : purpose === "Cover"
        ? message(locale, "Choose cover photo", "Elegir portada")
        : message(
            locale,
            "Attach photos or video",
            "Adjuntar imágenes o vídeo",
          );
  return (
    <div
      ref={container}
      className={`media-uploader ${compact ? "upload-compact" : ""}`}
    >
      <input
        ref={input}
        type="file"
        className="sr-only"
        accept={
          stillOnly
            ? "image/jpeg,image/png,image/webp"
            : "image/jpeg,image/png,image/webp,video/mp4,video/webm"
        }
        multiple={max > 1}
        disabled={blocked}
        aria-label={
          stillOnly
            ? `${label} (${message(locale, "file", "archivo")})`
            : message(locale, "Choose photos or video", "Elegir fotos o vídeo")
        }
        onChange={(e) => void select(e.target.files)}
      />
      {media.length > 0 && (
        <div className="upload-preview-list">
          {media.map((m, i) => (
            <div className="upload-preview" key={m.id} data-media-id={m.id}>
              <div className="upload-preview-visual">
                {m.kind === "image" || m.posterUrl ? (
                  <Image
                    src={m.posterUrl ?? m.url}
                    width={m.width}
                    height={m.height}
                    alt={m.alt || ""}
                    unoptimized
                  />
                ) : (
                  <Film size={24} />
                )}
                {m.kind !== "image" && (
                  <span className="upload-kind">
                    {m.kind === "gif" ? "GIF" : `${Math.round(m.duration)} s`}
                  </span>
                )}
                <button
                  type="button"
                  className="icon-button"
                  disabled={busy || !!photo.active || disabled}
                  aria-label={message(locale, "Remove file", "Quitar archivo")}
                  onClick={() => onChange(media.filter((x) => x.id !== m.id))}
                >
                  <X size={15} />
                </button>
              </div>
              {!stillOnly && m.kind === "image" && (
                <div className="upload-photo-actions">
                  <button
                    type="button"
                    className="button button-outline button-small upload-edit-photo"
                    disabled={busy || disabled}
                    onClick={() => photo.open(m)}
                  >
                    <SlidersHorizontal size={15} />
                    {message(locale, "Edit photo", "Editar foto")}
                  </button>
                  <span>
                    {m.width} × {m.height}
                  </span>
                </div>
              )}
              {!stillOnly && (
                <details className="upload-description">
                  <summary>
                    {message(locale, "Alternative text", "Texto alternativo")}
                  </summary>
                  <label>
                    {message(
                      locale,
                      "Describe this file",
                      "Describe este archivo",
                    )}
                    <input
                      value={m.alt}
                      maxLength={500}
                      disabled={busy || !!photo.active || disabled}
                      onChange={(e) =>
                        onChange(
                          media.map((x, j) =>
                            j === i ? { ...x, alt: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </label>
                </details>
              )}
            </div>
          ))}
        </div>
      )}
      <div className="upload-tools">
        <button
          type="button"
          className={compact ? "attachment-button" : "button button-outline"}
          title={label}
          aria-label={label}
          disabled={blocked}
          onClick={() => input.current?.click()}
        >
          <ImagePlus size={19} />
          {!compact &&
            (busy
              ? message(
                  locale,
                  "Preparing your file…",
                  "Preparando tu archivo…",
                )
              : stillOnly
                ? message(locale, "Choose image", "Elegir imagen")
                : message(
                    locale,
                    "Add photos or video",
                    "Añadir fotos o vídeo",
                  ))}
        </button>
        {busy && compact && (
          <span role="status">
            {message(locale, "Preparing file…", "Preparando archivo…")}
          </span>
        )}
      </div>
      {!compact && (
        <small>
          {stillOnly
            ? message(
                locale,
                "JPEG, PNG or WebP · up to 8 MB",
                "JPEG, PNG o WebP · hasta 8 MB",
              )
            : message(
                locale,
                "Up to 4 images (8 MB each) or 1 video (50 MB, 3 min). Reels: up to 90 s.",
                "Hasta 4 imágenes (8 MB cada una) o 1 vídeo (50 MB, 3 min). Reels: hasta 90 s.",
              )}
        </small>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {photo.active && (
        <PhotoEditor
          key={photo.active.media.id}
          media={photo.active.media}
          source={photo.active.url}
          initial={photo.active.settings}
          locale={locale}
          busy={photo.saving}
          error={photo.error}
          onClosed={() => {
            const id = photo.takeFocusId();
            if (id)
              container.current
                ?.querySelector<HTMLElement>(
                  `[data-media-id="${id}"] .upload-edit-photo`,
                )
                ?.focus({ preventScroll: true });
          }}
          onClose={photo.close}
          onApply={photo.apply}
        />
      )}
    </div>
  );
}
