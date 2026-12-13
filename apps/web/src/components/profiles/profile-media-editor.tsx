"use client";
import { message } from "@/lib/i18n/messages";

import { useRef } from "react";
import { Camera, ImagePlus, Trash2 } from "lucide-react";
import { MotionImage } from "@/components/media/motion-image";
import type { Locale } from "@/lib/api";
export function ProfileMediaEditor({
  avatar,
  cover,
  username,
  locale,
  disabled,
  onPick,
  onRemove,
}: {
  avatar: string | null;
  cover: string | null;
  username: string;
  locale: Locale;
  disabled: boolean;
  onPick: (file: File, cover: boolean) => void;
  onRemove: (cover: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null),
    target = useRef(false);
  function choose(isCover: boolean) {
    target.current = isCover;
    input.current?.click();
  }
  return (
    <section className="profile-media-editor">
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        hidden
        aria-label={message(
          locale,
          "Choose profile image",
          "Elegir imagen de perfil",
        )}
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file, target.current);
          e.target.value = "";
        }}
      />
      <div className="profile-editor-cover">
        {cover ? (
          <MotionImage
            src={cover}
            alt={message(locale, "Cover preview", "Vista previa de portada")}
            fill
          />
        ) : (
          <div className="profile-cover-art" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        )}
        <button
          type="button"
          className="profile-photo-action"
          disabled={disabled}
          onClick={() => choose(true)}
        >
          <ImagePlus size={17} />
          {message(locale, "Change cover", "Cambiar portada")}
        </button>
        {cover && (
          <button
            type="button"
            className="profile-photo-remove"
            disabled={disabled}
            onClick={() => onRemove(true)}
            aria-label={message(locale, "Remove cover", "Quitar portada")}
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
      <div className="profile-editor-identity">
        <div className="profile-editor-avatar">
          {avatar ? (
            <MotionImage
              src={avatar}
              alt={message(locale, "Avatar preview", "Vista previa del avatar")}
              fill
            />
          ) : (
            <span>{username.slice(0, 2).toUpperCase()}</span>
          )}
          <button
            type="button"
            className="profile-avatar-camera"
            onClick={() => choose(false)}
            disabled={disabled}
            aria-label={message(
              locale,
              "Change profile photo",
              "Cambiar foto de perfil",
            )}
          >
            <Camera size={18} />
          </button>
        </div>
        <div>
          <strong>@{username}</strong>
          <p>
            {message(
              locale,
              "Make it feel like you.",
              "Haz que se sienta como tú.",
            )}
          </p>
        </div>
        {avatar && (
          <button
            type="button"
            className="profile-inline-remove"
            disabled={disabled}
            onClick={() => onRemove(false)}
          >
            {message(locale, "Remove photo", "Quitar foto")}
          </button>
        )}
      </div>
      <p className="profile-media-hint">
        {message(
          locale,
          "Photo or GIF · up to 8 MB. Each new photo or cover creates a public post on your profile and feed.",
          "Foto o GIF · hasta 8 MB. Cada nueva foto o portada crea una publicación pública en tu perfil y en el feed.",
        )}
      </p>
    </section>
  );
}
