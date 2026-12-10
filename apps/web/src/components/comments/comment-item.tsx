"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import type { Comment, Locale, Account } from "@/lib/api";
import { CatalogGif } from "@/components/gifs/catalog-gif";
import { MediaGallery } from "@/components/media/media-gallery";
import { Avatar } from "@/components/ui";
export function CommentItem({
  comment: c,
  children,
  me,
  postOwner,
  locale,
  onReply,
  onLike,
  onEdit,
  onRemove,
  pending,
}: {
  comment: Comment;
  children?: React.ReactNode;
  me: Account | null;
  postOwner: string;
  locale: Locale;
  onReply: (c: Comment) => void;
  onLike: (c: Comment) => void;
  onEdit: (c: Comment, body: string) => Promise<boolean>;
  onRemove: (c: Comment) => void;
  pending: boolean;
}) {
  const en = locale === "en";
  const [editing, setEditing] = useState(false),
    [body, setBody] = useState(c.body),
    [collapsed, setCollapsed] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (await onEdit(c, body)) setEditing(false);
  }
  return (
    <article className="comment-node">
      <div className="comment-main">
        {!c.removed && (
          <Link href={`/u/${c.username}`}>
            <Avatar name={c.username} src={c.avatarUrl} size="small" />
          </Link>
        )}
        <div className="comment-content">
          {c.removed ? (
            <p className="comment-removed">
              {en ? "Comment deleted" : "Comentario eliminado"}
            </p>
          ) : (
            <>
              <div className="comment-author">
                <Link href={`/u/${c.username}`}>
                  <strong>{c.displayName}</strong>
                </Link>
                <time dateTime={c.createdAt}>
                  {new Intl.DateTimeFormat(locale, {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(c.createdAt))}
                </time>
                {c.editedAt && <small>{en ? "edited" : "editado"}</small>}
              </div>
              {editing ? (
                <form className="form-stack" onSubmit={submit}>
                  <label className="sr-only" htmlFor={`edit-${c.id}`}>
                    {en ? "Edit comment" : "Editar comentario"}
                  </label>
                  <textarea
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
                      {en ? "Save" : "Guardar"}
                    </button>
                    <button
                      type="button"
                      className="button button-outline button-small"
                      disabled={pending}
                      onClick={() => setEditing(false)}
                    >
                      {en ? "Cancel" : "Cancelar"}
                    </button>
                  </div>
                </form>
              ) : (
                <p className="comment-body">{c.body}</p>
              )}
              {c.gifId && <CatalogGif id={c.gifId} locale={locale} />}
              <MediaGallery
                media={c.media ?? []}
                locale={locale}
                download={c.allowDownloads || me?.id === c.authorId}
              />
              <div className="comment-actions">
                <button
                  aria-label={
                    en
                      ? `Like comment by @${c.username}`
                      : `Me gusta el comentario de @${c.username}`
                  }
                  aria-pressed={c.isLiked}
                  disabled={pending}
                  onClick={() => onLike(c)}
                  className={c.isLiked ? "liked" : ""}
                >
                  <Heart size={15} fill={c.isLiked ? "currentColor" : "none"} />
                  {c.likes}
                </button>
                {c.depth < 3 && (
                  <button onClick={() => onReply(c)}>
                    {en
                      ? `Reply to @${c.username}`
                      : `Responder a @${c.username}`}
                  </button>
                )}
                {me?.id === c.authorId && !editing && (
                  <button
                    disabled={pending}
                    onClick={() => {
                      setBody(c.body);
                      setEditing(true);
                    }}
                  >
                    {en ? "Edit" : "Editar"}
                  </button>
                )}
                {me && (me.id === c.authorId || me.id === postOwner) && (
                  <button disabled={pending} onClick={() => onRemove(c)}>
                    {en ? "Delete" : "Eliminar"}
                  </button>
                )}
              </div>
            </>
          )}
          {children && (
            <button
              className="comment-collapse"
              aria-expanded={!collapsed}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed
                ? en
                  ? "Show replies"
                  : "Mostrar respuestas"
                : en
                  ? "Hide replies"
                  : "Ocultar respuestas"}
            </button>
          )}
        </div>
      </div>
      {!collapsed && children && (
        <div className="comment-children">{children}</div>
      )}
    </article>
  );
}
