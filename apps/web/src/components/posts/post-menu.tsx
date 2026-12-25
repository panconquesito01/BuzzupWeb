"use client";
import { useState, useRef, useEffect } from "react";
import {
  MoreHorizontal,
  PencilLine,
  ExternalLink,
  Link as LinkIcon,
  Bookmark,
  Download,
  Trash2,
} from "lucide-react";
import type { Post, Locale } from "@/lib/api";
import { copy } from "@/lib/copy";
import { SafetyActions } from "@/components/safety/safety-actions";
import { message } from "@/lib/i18n/messages";
export function PostMenu({
  post: p,
  locale,
  isOwner,
  signedIn = false,
  onEdit,
  onOpen,
  onShare,
  onSave,
  onDownloads,
  onRemove,
  savePending = false,
}: {
  post: Post;
  locale: Locale;
  isOwner: boolean;
  signedIn?: boolean;
  onEdit?: () => void;
  onOpen: () => void;
  onShare: () => void;
  onSave: () => void;
  onDownloads?: () => void;
  onRemove: () => void;
  savePending?: boolean;
}) {
  const t = copy(locale);
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !menu.current?.contains(event.target))
        setMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menu.current?.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menuOpen]);
  return (
    <details
      className="post-menu"
      ref={menu}
      open={menuOpen}
      onToggle={(e) => setMenuOpen(e.currentTarget.open)}
    >
      <summary
        aria-label={t.more}
        onClick={(e) => {
          e.preventDefault();
          setMenuOpen(!menuOpen);
        }}
      >
        <MoreHorizontal size={20} />
      </summary>
      <div onClick={() => setMenuOpen(false)}>
        {isOwner && onEdit && (
          <button
            onClick={() => {
              menu.current?.querySelector("summary")?.focus();
              onEdit?.();
            }}
          >
            <PencilLine size={17} />
            {message(locale, "Edit post", "Editar publicación")}
          </button>
        )}
        <button onClick={() => onOpen()}>
          <ExternalLink size={17} />
          {t.view}
        </button>
        <button onClick={onShare}>
          <LinkIcon size={17} />
          {t.share}
        </button>
        <button onClick={onSave} disabled={savePending}>
          <Bookmark size={17} />
          {p.isSaved ? t.unsave : t.save}
        </button>
        {isOwner && !!p.media?.length && onDownloads && (
          <button onClick={onDownloads}>
            <Download size={17} />
            {p.allowDownloads
              ? message(locale, "Disable downloads", "Desactivar descargas")
              : message(locale, "Allow downloads", "Permitir descargas")}
          </button>
        )}
        {!isOwner && signedIn && (
          <SafetyActions
            target={{ kind: "Post", id: p.id }}
            author={{ id: p.authorId, username: p.username }}
            locale={locale}
            onSelect={() => menu.current?.querySelector("summary")?.focus()}
          />
        )}
        {isOwner && (
          <button
            className="post-remove"
            onClick={() => {
              menu.current?.querySelector("summary")?.focus();
              onRemove();
            }}
          >
            <Trash2 size={17} />
            {t.remove}
          </button>
        )}
      </div>
    </details>
  );
}
