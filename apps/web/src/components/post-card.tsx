"use client";
import { message, formatMessage } from "@/lib/i18n/messages";

import type { Account, Locale, Post } from "@/lib/api";
import { copy } from "@/lib/copy";
import Link from "@/components/navigation/localized-link";
import { MediaGallery } from "./media/media-gallery";
import { CatalogGif } from "./gifs/catalog-gif";
import { HashtagText } from "./discovery/hashtag-text";
import { PostMenu } from "./posts/post-menu";
import { PostActions } from "./posts/post-actions";
import { Avatar } from "./ui";
import { ConfirmActionDialog } from "./controls/confirm-action-dialog";
import { EditPostDialog } from "./posts/edit-post-dialog";
import { useState, type MouseEvent } from "react";
import { Plus, LockKeyhole, Check, Tag } from "lucide-react";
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
  onEdited,
}: {
  post: Post;
  me: Account | null;
  locale: Locale;
  onOpen: (mediaIndex?: number) => void;
  onLike: () => void;
  onSave: () => void;
  onFollow: () => void;
  onShare: () => void;
  onRemove: () => Promise<void>;
  likePending?: boolean;
  savePending?: boolean;
  followPending?: boolean;
  repostPending?: boolean;
  hideMedia?: boolean;
  onEdited?: (post: Post) => void;
  onRepost?: () => void;
  onDownloads?: () => void;
}) {
  const t = copy(locale);
  const [editing, setEditing] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [expanded, setExpanded] = useState(false);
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
    <>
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
              {p.updatedAt && (
                <span
                  className="post-edited"
                  title={new Intl.DateTimeFormat(locale, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(p.updatedAt))}
                >
                  {message(locale, "edited", "editado")}
                </span>
              )}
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
          <PostMenu
            post={p}
            locale={locale}
            isOwner={me?.id === p.authorId}
            signedIn={!!me}
            onEdit={onEdited ? () => setEditing(true) : undefined}
            onOpen={() => onOpen()}
            onShare={onShare}
            onSave={onSave}
            onRemove={() => setWithdrawing(true)}
            onDownloads={onDownloads}
            savePending={savePending}
          />
        </div>
        <div className="post-context">
          <span className="post-topic">
            <Tag size={12} />
            {t[p.topic as keyof Copy] ?? p.topic}
          </span>
          {p.isSample && <span className="sample-label">{t.sample}</span>}
        </div>
        <div className="post-copy">
          {p.title && (
            <h3 className="post-title">
              <a href={`/post/${p.id}`} onClick={openLink}>
                {p.title}
              </a>
            </h3>
          )}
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
          {p.body && (
            <p className="post-body">
              <HashtagText
                body={
                  !expanded && p.body.length > 520
                    ? `${p.body.slice(0, 520)}…`
                    : p.body
                }
              />
            </p>
          )}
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
        {!hideMedia && (!!p.illustration || !!p.media?.length || !!p.gifId) && (
          <div className="post-media-frame">
            {p.illustration && (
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
          </div>
        )}
        <PostActions
          post={p}
          locale={locale}
          onOpen={() => onOpen()}
          onLike={onLike}
          onSave={onSave}
          onRepost={onRepost}
          likePending={likePending}
          savePending={savePending}
          repostPending={repostPending}
        />
      </article>
      {withdrawing && me?.id === p.authorId && (
        <ConfirmActionDialog
          locale={locale}
          title={t.remove}
          description={message(
            locale,
            "This post will no longer be available. You can cancel to keep it.",
            "Esta publicación dejará de estar disponible. Puedes cancelar para conservarla.",
          )}
          confirmLabel={t.remove}
          pendingLabel={message(
            locale,
            "Withdrawing post…",
            "Retirando publicación…",
          )}
          onConfirm={onRemove}
          onClose={() => setWithdrawing(false)}
        />
      )}
      {editing && me?.id === p.authorId && onEdited && (
        <EditPostDialog
          post={p}
          me={me}
          locale={locale}
          onClose={() => setEditing(false)}
          onSaved={onEdited}
        />
      )}
    </>
  );
}
