"use client";
import { message, formatMessage } from "@/lib/i18n/messages";

import type { Account, Locale, Post } from "@/lib/api";
import { copy } from "@/lib/copy";
import Link from "@/components/navigation/localized-link";
import { MediaGallery } from "./media/media-gallery";
import { CatalogGif } from "./gifs/catalog-gif";
import { HashtagText } from "./discovery/hashtag-text";
import { ShareMenu } from "./sharing/share-menu";
import { Avatar } from "./ui";
import { useState, useRef, useEffect, type MouseEvent } from "react";
import {
  Plus,
  MoreHorizontal,
  LockKeyhole,
  Heart,
  MessageCircle,
  Bookmark,
  Check,
  Repeat2,
} from "lucide-react";
type Copy = ReturnType<typeof copy>;
export function PostCard({
  post: p,
  me,
  locale,
  onOpen,
  onLike,
  onSave,
  onFollow,
  onShare,
  onRemove,
  likePending = false,
  savePending = false,
  followPending = false,
  repostPending = false,
  onRepost,
  onDownloads,
  hideMedia = false,
}: {
  post: Post;
  me: Account | null;
  locale: Locale;
  onOpen: (mediaIndex?: number) => void;
  onLike: () => void;
  onSave: () => void;
  onFollow: () => void;
  onShare: () => void;
  onRemove: () => void;
  likePending?: boolean;
  savePending?: boolean;
  followPending?: boolean;
  repostPending?: boolean;
  hideMedia?: boolean;
  onRepost?: () => void;
  onDownloads?: () => void;
}) {
  const t = copy(locale);
  const [expanded, setExpanded] = useState(false);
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
  function openLink(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.button === 0 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      !event.altKey
    ) {
      event.preventDefault();
      onOpen();
    }
  }
  const time = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(p.createdAt));
  return (
    <article
      className={`post-card ${hideMedia ? "post-detail-summary" : p.illustration ? "post-visual" : "post-text"}`}
    >
      <div className="post-header">
        <Link
          href={`/u/${p.username}`}
          aria-label={formatMessage(
            locale,
            "View @{0} profile",
            "Ver perfil de @{0}",
            [p.username],
          )}
        >
          <Avatar name={p.username} src={p.avatarUrl} />
        </Link>
        <div className="post-author">
          <strong>
            <Link href={`/u/${p.username}`}>{p.displayName}</Link>
          </strong>
          <span>
            @{p.username}
            <span>·</span>
            <a
              href={`/post/${p.id}`}
              onClick={openLink}
              aria-label={`${t.view}: ${time}`}
            >
              <time dateTime={p.createdAt}>{time}</time>
            </a>
            {p.audience === "Followers" && <LockKeyhole size={12} />}
          </span>
        </div>
        {me?.id !== p.authorId && (
          <button
            className="follow-inline"
            onClick={onFollow}
            disabled={followPending}
            aria-pressed={p.isFollowing}
            aria-label={`${p.isFollowing ? t.unfollow : t.follow} @${p.username}`}
          >
            {p.isFollowing ? t.following : t.follow}
            {p.isFollowing ? <Check size={13} /> : <Plus size={13} />}
          </button>
        )}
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
            <button onClick={() => onOpen()}>{t.view}</button>
            <button onClick={onShare}>{t.share}</button>
            {me?.id === p.authorId && !!p.media?.length && onDownloads && (
              <button onClick={onDownloads}>
                {p.allowDownloads
                  ? message(locale, "Disable downloads", "Desactivar descargas")
                  : message(locale, "Allow downloads", "Permitir descargas")}
              </button>
            )}
            {me?.id === p.authorId && (
              <button onClick={onRemove}>{t.remove}</button>
            )}
          </div>
        </details>
      </div>
      <div className="post-copy">
        {p.profileChange && (
          <p className="profile-change-label">
            {p.profileChange === "avatar"
              ? message(
                  locale,
                  "Updated their profile photo",
                  "Actualizó su foto de perfil",
                )
              : message(
                  locale,
                  "Updated their cover photo",
                  "Actualizó su foto de portada",
                )}
          </p>
        )}
        <p className="post-body">
          <HashtagText
            body={
              !expanded && p.body.length > 520
                ? `${p.body.slice(0, 520)}…`
                : p.body
            }
          />
        </p>
        {p.body.length > 520 && (
          <button
            className="read-more"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? t.readLess : t.readMore}
          </button>
        )}
      </div>
      {!hideMedia && p.illustration && (
        <button
          className={`post-art art-${p.illustration}`}
          aria-label={t.view}
          onClick={() => onOpen()}
        >
          {p.illustration === "studio" ? (
            <>
              <div className="art-paper">
                <span>
                  {message(locale, "Less, but", "Menos, pero")}
                  <br />
                  {message(locale, "Better.", "Mejor.")}
                </span>
                <i />
                <small>
                  {message(
                    locale,
                    "Notes on the everyday.",
                    "Notas de lo cotidiano.",
                  )}
                </small>
              </div>
              <div className="art-ball" />
              <span className="art-caption">
                {message(
                  locale,
                  "Form / feeling / function",
                  "Forma / emoción / función",
                )}
              </span>
            </>
          ) : (
            <>
              <span className="landscape-sun" />
              <span className="landscape-hill hill-back" />
              <span className="landscape-hill hill-front" />
              <span className="landscape-label">
                {message(locale, "Take the", "Toma el")}
                <br />
                <em>{message(locale, "long way.", "camino largo.")}</em>
              </span>
            </>
          )}
        </button>
      )}
      {!hideMedia && (
        <MediaGallery
          media={p.media ?? []}
          onOpen={onOpen}
          permalink={`/post/${p.id}`}
          locale={locale}
          download={p.allowDownloads || me?.id === p.authorId}
        />
      )}
      {!hideMedia && p.gifId && (
        <div className="post-catalog-gif">
          <CatalogGif
            id={p.gifId}
            locale={locale}
            presentation="post"
            onOpen={() => onOpen(0)}
          />
        </div>
      )}
      <div className="post-meta">
        <span className="post-topic">
          {t[p.topic as keyof Copy] ?? p.topic}
        </span>
        {p.isSample && <span className="sample-label">{t.sample}</span>}
      </div>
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
        </button>
        <button aria-label={t.reply} onClick={() => onOpen()}>
          <MessageCircle size={19} />
          <span>
            {new Intl.NumberFormat(locale, { notation: "compact" }).format(
              p.replies,
            )}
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
    </article>
  );
}
