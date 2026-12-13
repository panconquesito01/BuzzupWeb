"use client";
import type { Post, Locale } from "@/lib/api";
import { Heart, MessageCircle, Repeat2, Bookmark } from "lucide-react";
import { ShareMenu } from "@/components/sharing/share-menu";
import { copy } from "@/lib/copy";
import { message } from "@/lib/i18n/messages";
export function PostActions({
  post: p,
  locale,
  onOpen,
  onLike,
  onSave,
  onRepost,
  likePending = false,
  savePending = false,
  repostPending = false,
}: {
  post: Post;
  locale: Locale;
  onOpen: () => void;
  onLike: () => void;
  onSave: () => void;
  onRepost?: () => void;
  likePending?: boolean;
  savePending?: boolean;
  repostPending?: boolean;
}) {
  const t = copy(locale);
  return (
    <div className="post-actions">
      <button
        className={p.isLiked ? "liked" : ""}
        aria-label={t.like}
        aria-pressed={p.isLiked}
        disabled={likePending}
        aria-busy={likePending}
        onClick={onLike}
      >
        <Heart size={19} fill={p.isLiked ? "currentColor" : "none"} />
        <span>
          {new Intl.NumberFormat(locale, { notation: "compact" }).format(
            p.likes,
          )}
        </span>
        <span className="post-action-label">{t.like}</span>
      </button>
      <button aria-label={t.reply} title={t.reply} onClick={() => onOpen()}>
        <MessageCircle size={19} />
        <span>
          {new Intl.NumberFormat(locale, { notation: "compact" }).format(
            p.replies,
          )}
        </span>
        <span className="post-action-label">
          {message(locale, "Comments", "Comentarios")}
        </span>
      </button>
      {onRepost && p.audience === "Public" && (
        <button
          aria-label={
            p.isReposted
              ? message(locale, "Undo repost", "Deshacer republicación")
              : message(
                  locale,
                  "Repost to my profile",
                  "Republicar en mi perfil",
                )
          }
          aria-pressed={p.isReposted}
          disabled={repostPending}
          className={p.isReposted ? "is-reposted" : ""}
          onClick={onRepost}
        >
          <Repeat2 size={19} />
          <span>{p.reposts || 0}</span>
        </button>
      )}
      <ShareMenu
        id={p.id}
        locale={locale}
        labeled
        onRepost={p.audience === "Public" ? onRepost : undefined}
        isReposted={p.isReposted}
        repostPending={repostPending}
      />
      <button
        className={`save-action ${p.isSaved ? "is-saved" : ""}`}
        aria-label={p.isSaved ? t.unsave : t.save}
        aria-pressed={p.isSaved}
        disabled={savePending}
        aria-busy={savePending}
        onClick={onSave}
      >
        <Bookmark size={19} fill={p.isSaved ? "currentColor" : "none"} />
      </button>
    </div>
  );
}
