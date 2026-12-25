"use client";
import { message, formatMessage } from "@/lib/i18n/messages";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { SafetyActions } from "@/components/safety/safety-actions";
import Link from "@/components/navigation/localized-link";
import { ShareMenu } from "@/components/sharing/share-menu";
import {
  Heart,
  MessageCircle,
  MoreHorizontal,
  PencilLine,
  Trash2,
  ChevronDown,
  ChevronUp,
  CornerDownRight,
} from "lucide-react";
import type { Comment, Locale, Account } from "@/lib/api";
import { CatalogGif } from "@/components/gifs/catalog-gif";
import { MediaGallery } from "@/components/media/media-gallery";
import { useMediaViewer } from "@/components/media/media-viewer-context";
import { Avatar } from "@/components/ui";
export function CommentItem({
  comment: c,
  children,
  me,
  postOwner,
  postId,
  locale,
  onReply,
  onLike,
  onEdit,
  onRemove,
  pending,
  parentUsername,
  replyCount = 0,
}: {
  comment: Comment;
  children?: React.ReactNode;
  me: Account | null;
  postOwner: string;
  postId: string;
  locale: Locale;
  onReply: (c: Comment) => void;
  onLike: (c: Comment) => void;
  onEdit: (c: Comment, body: string) => Promise<boolean>;
  onRemove: (c: Comment) => void;
  pending: boolean;
  parentUsername?: string;
  replyCount?: number;
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  const openMedia = useMediaViewer();
  const openAttachment = openMedia
    ? (index: number, gif = false) =>
        openMedia({
          commentId: c.id,
          media: gif ? [] : (c.media ?? []),
          gifId: gif ? c.gifId : null,
          index,
          allowDownloads: c.allowDownloads || me?.id === c.authorId,
        })
    : undefined;
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (
        menu.current &&
        event.target instanceof Node &&
        !menu.current.contains(event.target)
      )
        menu.current.open = false;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && menu.current?.open) {
        event.stopPropagation();
        menu.current.open = false;
        menu.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape, true);
    };
  }, []);
  const [editing, setEditing] = useState(false),
    [body, setBody] = useState(c.body),
    [collapsed, setCollapsed] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (await onEdit(c, body)) {
      setEditing(false);
      menu.current?.querySelector("summary")?.focus();
    }
  }
  return (
    <article
      className="comment-node"
      data-depth={c.depth}
      id={`comment-${c.id}`}
      tabIndex={-1}
    >
      <div className="comment-main">
        {!c.removed && (
          <Link href={`/u/${c.username}`} aria-label={`@${c.username}`}>
            <Avatar name={c.username} src={c.avatarUrl} size="small" />
          </Link>
        )}
        <div className="comment-content">
          {c.removed ? (
            <p className="comment-removed">
              {message(locale, "Comment deleted", "Comentario eliminado")}
            </p>
          ) : (
            <>
              <div className="comment-author">
                <Link href={`/u/${c.username}`}>
                  <strong>{c.displayName}</strong>
                </Link>
                {c.authorId === postOwner && (
                  <span className="comment-author-badge">
                    {message(locale, "Author", "Autor")}
                  </span>
                )}
                <time dateTime={c.createdAt}>
                  {new Intl.DateTimeFormat(locale, {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(c.createdAt))}
                </time>
                {c.editedAt && (
                  <small>{message(locale, "edited", "editado")}</small>
                )}
              </div>
              {me && (
                <details className="comment-more" ref={menu}>
                  <summary
                    aria-label={message(
                      locale,
                      "Comment options",
                      "Opciones del comentario",
                    )}
                  >
                    <MoreHorizontal size={17} />
                  </summary>
                  <div className="comment-more-options">
                    {" "}
                    {me?.id === c.authorId && !editing && (
                      <button
                        disabled={pending}
                        onClick={() => {
                          if (menu.current) menu.current.open = false;
                          setBody(c.body);
                          setEditing(true);
                        }}
                      >
                        <PencilLine size={15} />
                        {message(locale, "Edit", "Editar")}
                      </button>
                    )}
                    {me && (me.id === c.authorId || me.id === postOwner) && (
                      <button
                        className="comment-delete"
                        disabled={pending}
                        onClick={() => {
                          if (menu.current) menu.current.open = false;
                          menu.current?.querySelector("summary")?.focus();
                          onRemove(c);
                        }}
                      >
                        <Trash2 size={15} />
                        {message(locale, "Delete", "Eliminar")}
                      </button>
                    )}
                    {me.id !== c.authorId && (
                      <SafetyActions
                        target={{ kind: "Comment", id: c.id }}
                        author={{ id: c.authorId, username: c.username }}
                        locale={locale}
                        onSelect={() => {
                          if (menu.current) menu.current.open = false;
                          menu.current?.querySelector("summary")?.focus();
                        }}
                      />
                    )}
                  </div>
                </details>
              )}
              {c.parentId && (
                <div className="comment-parent-context">
                  <CornerDownRight size={12} />
                  {parentUsername
                    ? formatMessage(
                        locale,
                        "Reply to @{0}",
                        "Respuesta a @{0}",
                        [parentUsername],
                      )
                    : message(locale, "Reply", "Respuesta")}
                </div>
              )}
              {editing ? (
                <form className="form-stack" onSubmit={submit}>
                  <label className="sr-only" htmlFor={`edit-${c.id}`}>
                    {message(locale, "Edit comment", "Editar comentario")}
                  </label>
                  <textarea
                    autoFocus
                    id={`edit-${c.id}`}
                    value={body}
                    required={!c.media?.length && !c.gifId}
                    maxLength={3000}
                    rows={3}
                    disabled={pending}
                    onChange={(e) => setBody(e.target.value)}
                  />
                  <div className="comment-edit-actions">
                    <button
                      className="button button-ink button-small"
                      disabled={
                        pending ||
                        (!body.trim() && !c.media?.length && !c.gifId)
                      }
                    >
                      {message(locale, "Save", "Guardar")}
                    </button>
                    <button
                      type="button"
                      className="button button-outline button-small"
                      disabled={pending}
                      onClick={() => {
                        setEditing(false);
                        menu.current?.querySelector("summary")?.focus();
                      }}
                    >
                      {message(locale, "Cancel", "Cancelar")}
                    </button>
                  </div>
                </form>
              ) : (
                <p className="comment-body">{c.body}</p>
              )}
              {c.gifId && (
                <CatalogGif
                  id={c.gifId}
                  locale={locale}
                  onOpen={
                    openAttachment ? () => openAttachment(0, true) : undefined
                  }
                />
              )}
              <MediaGallery
                media={c.media ?? []}
                onOpen={
                  openAttachment ? (index) => openAttachment(index) : undefined
                }
                locale={locale}
                download={c.allowDownloads || me?.id === c.authorId}
              />
              <div className="comment-actions">
                <button
                  aria-label={formatMessage(
                    locale,
                    "Like comment by @{0}",
                    "Me gusta el comentario de @{0}",
                    [c.username],
                  )}
                  aria-pressed={c.isLiked}
                  disabled={pending}
                  aria-busy={pending}
                  onClick={() => onLike(c)}
                  className={c.isLiked ? "liked" : ""}
                >
                  <Heart size={15} fill={c.isLiked ? "currentColor" : "none"} />
                  <span>{message(locale, "Like", "Me gusta")}</span>
                  <span className="comment-like-count">
                    {new Intl.NumberFormat(locale, {
                      notation: "compact",
                    }).format(c.likes)}
                  </span>
                </button>
                {c.depth < 3 && (
                  <button onClick={() => onReply(c)}>
                    <MessageCircle size={15} />
                    {message(locale, "Reply", "Responder")}
                  </button>
                )}
                <ShareMenu
                  id={postId}
                  locale={locale}
                  commentId={c.id}
                  labeled
                />
              </div>
            </>
          )}
          {children && (
            <button
              className="comment-collapse"
              aria-expanded={!collapsed}
              aria-controls={`replies-${c.id}`}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
              {collapsed
                ? message(locale, "Show replies", "Mostrar respuestas")
                : message(locale, "Hide replies", "Ocultar respuestas")}
              <span className="reply-count">{replyCount}</span>
            </button>
          )}
        </div>
      </div>
      {children && (
        <div
          className="comment-children"
          id={`replies-${c.id}`}
          hidden={collapsed}
        >
          {children}
        </div>
      )}
    </article>
  );
}
