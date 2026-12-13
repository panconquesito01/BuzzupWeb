"use client";
import { message } from "@/lib/i18n/messages";

import { useEffect, useRef, useState } from "react";
import {
  MoreHorizontal,
  Download,
  Link as LinkIcon,
  ExternalLink,
} from "lucide-react";
import type { Media, Locale } from "@/lib/api";
import { downloadFile } from "./downloads";
export function MediaOptions({
  media,
  locale,
  download,
  permalink,
}: {
  media: Media;
  locale: Locale;
  download: boolean;
  permalink?: string;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  useEffect(() => {
    if (!open) return;
    function close(e: PointerEvent) {
      if (e.target instanceof Node && !ref.current?.contains(e.target))
        setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        ref.current?.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", close);
    ref.current?.addEventListener("keydown", escape);
    const current = ref.current;
    return () => {
      document.removeEventListener("pointerdown", close);
      current?.removeEventListener("keydown", escape);
    };
  }, [open]);
  async function save() {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      await downloadFile(media);
      setOpen(false);
    } catch {
      setNotice(
        message(
          locale,
          "Download unavailable. The author may have changed permission.",
          "La descarga no está disponible. El autor puede haber cambiado el permiso.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    const url = new URL(permalink ?? media.url, location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setNotice(message(locale, "Link copied.", "Enlace copiado."));
      setOpen(false);
    } catch {
      setNotice(
        message(locale, "Copy this link: ", "Copia este enlace: ") + url,
      );
    }
  }
  return (
    <div className="media-options-wrap">
      <details className="media-options" ref={ref} open={open}>
        <summary
          aria-label={message(locale, "Media options", "Opciones del archivo")}
          title={message(locale, "More options", "Más opciones")}
          onClick={(event) => {
            event.preventDefault();
            setOpen(!open);
          }}
        >
          <MoreHorizontal size={23} />
        </summary>
        <div className="media-options-menu">
          {download && (
            <button type="button" disabled={busy} onClick={() => void save()}>
              <Download size={17} />
              {message(locale, "Download file", "Descargar archivo")}
            </button>
          )}
          <button type="button" onClick={() => void copy()}>
            <LinkIcon size={17} />
            {message(locale, "Copy link", "Copiar enlace")}
          </button>
          <a
            href={media.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
          >
            <ExternalLink size={17} />
            {message(locale, "Open file", "Abrir archivo")}
          </a>
        </div>
      </details>
      {notice && (
        <p className="media-option-notice" role="status">
          {notice}
        </p>
      )}
    </div>
  );
}
