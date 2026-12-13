"use client";
import { message } from "@/lib/i18n/messages";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Link as LinkIcon,
  Check,
  Share2,
  Repeat2,
} from "lucide-react";
import type { Locale } from "@/lib/api";
export function ShareMenu({
  id,
  locale,
  commentId,
  labeled = false,
  profileUsername,
  onRepost,
  isReposted = false,
  repostPending = false,
}: (
  | { id: string; profileUsername?: never }
  | { id?: never; profileUsername: string }
) & {
  locale: Locale;
  commentId?: string;
  labeled?: boolean;
  onRepost?: () => void;
  isReposted?: boolean;
  repostPending?: boolean;
}) {
  const [open, setOpen] = useState(false),
    [copied, setCopied] = useState(false),
    [fallback, setFallback] = useState(false);
  const root = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (e.target instanceof Node && !root.current?.contains(e.target))
        setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        root.current?.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape, true);
    };
  }, [open]);
  function url() {
    return profileUsername
      ? `${location.origin}/u/${encodeURIComponent(profileUsername)}`
      : `${location.origin}/post/${id}${commentId ? `?comment=${encodeURIComponent(commentId)}` : ""}`;
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setFallback(false);
    } catch {
      setFallback(true);
    }
  }
  async function share() {
    try {
      await navigator.share({ title: "BuzzUp", url: url() });
      setOpen(false);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setFallback(true);
    }
  }
  return (
    <details
      className={`share-menu ${labeled ? "share-labeled" : ""}`}
      ref={root}
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary
        aria-label={
          profileUsername
            ? message(locale, "Share profile", "Compartir perfil")
            : commentId
              ? message(
                  locale,
                  "Share this comment",
                  "Comparte este comentario",
                )
              : message(locale, "Share post", "Compartir publicación")
        }
        onClick={(e) => {
          e.preventDefault();
          setOpen(!open);
          setCopied(false);
          setFallback(false);
        }}
      >
        <ArrowUpRight size={labeled ? 15 : 19} />
        {labeled && <span>{message(locale, "Share", "Compartir")}</span>}
      </summary>
      <div className="share-options">
        <strong>
          {profileUsername
            ? message(locale, "Share profile", "Compartir perfil")
            : commentId
              ? message(
                  locale,
                  "Share this comment",
                  "Comparte este comentario",
                )
              : message(
                  locale,
                  "Share this conversation",
                  "Comparte esta conversación",
                )}
        </strong>
        <p>
          {profileUsername
            ? message(
                locale,
                "Your profile only shows public information.",
                "Tu perfil solo muestra información pública.",
              )
            : message(
                locale,
                "Only people with access can open this post.",
                "Solo podrán abrirla las personas con acceso.",
              )}
        </p>
        {onRepost && (
          <button
            type="button"
            disabled={repostPending}
            aria-pressed={isReposted}
            onClick={() => {
              onRepost();
              setOpen(false);
            }}
          >
            <Repeat2 size={17} />
            {isReposted
              ? message(locale, "Undo repost", "Deshacer republicación")
              : message(
                  locale,
                  "Repost to my profile",
                  "Republicar en mi perfil",
                )}
          </button>
        )}
        <button type="button" onClick={() => void copy()}>
          {copied ? <Check size={17} /> : <LinkIcon size={17} />}
          <span>
            {copied
              ? message(locale, "Link copied", "Enlace copiado")
              : message(locale, "Copy link", "Copiar enlace")}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            if (typeof navigator.share === "function") void share();
            else void copy();
          }}
        >
          <Share2 size={17} />
          {message(locale, "Share with…", "Compartir con…")}
        </button>
        {fallback && (
          <label>
            {message(
              locale,
              "Select and copy this link",
              "Selecciona y copia este enlace",
            )}
            <input readOnly value={url()} onFocus={(e) => e.target.select()} />
          </label>
        )}
        <span role="status" className="sr-only">
          {copied ? message(locale, "Link copied", "Enlace copiado") : ""}
        </span>
      </div>
    </details>
  );
}
