"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Link as LinkIcon, Check, Share2 } from "lucide-react";
import type { Locale } from "@/lib/api";
export function ShareMenu({ id, locale }: { id: string; locale: Locale }) {
  const en = locale === "en";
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
        setOpen(false);
        root.current?.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  function url() {
    return `${location.origin}/post/${id}`;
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
      className="share-menu"
      ref={root}
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary
        aria-label={en ? "Share post" : "Compartir publicación"}
        onClick={(e) => {
          e.preventDefault();
          setOpen(!open);
          setCopied(false);
          setFallback(false);
        }}
      >
        <ArrowUpRight size={19} />
      </summary>
      <div className="share-options">
        <strong>
          {en ? "Share this conversation" : "Comparte esta conversación"}
        </strong>
        <p>
          {en
            ? "Only people with access can open this post."
            : "Solo podrán abrirla las personas con acceso."}
        </p>
        <button type="button" onClick={() => void copy()}>
          {copied ? <Check size={17} /> : <LinkIcon size={17} />}
          <span>
            {copied
              ? en
                ? "Link copied"
                : "Enlace copiado"
              : en
                ? "Copy link"
                : "Copiar enlace"}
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
          {en ? "Share with…" : "Compartir con…"}
        </button>
        {fallback && (
          <label>
            {en
              ? "Select and copy this link"
              : "Selecciona y copia este enlace"}
            <input readOnly value={url()} onFocus={(e) => e.target.select()} />
          </label>
        )}
        <span role="status" className="sr-only">
          {copied ? (en ? "Link copied" : "Enlace copiado") : ""}
        </span>
      </div>
    </details>
  );
}
