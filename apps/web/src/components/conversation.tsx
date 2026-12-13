"use client";
import { message } from "@/lib/i18n/messages";

import { useCallback, useRef, useState } from "react";

import useSWR from "swr";
import {
  api,
  type Account,
  type Locale,
  type Post,
  type Comment,
} from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { SocialPost } from "./posts/social-post";
import { MediaGallery } from "./media/media-gallery";
import { CatalogGif } from "./gifs/catalog-gif";
import { CommentThread } from "./comments/comment-thread";
import { CommentComposer } from "./comments/comment-composer";
export function Conversation({
  id,
  me,
  locale,
  onAuth,
  initialPost,
  onReplied,
  draft,
  onDraftChange,
  presentation = "dialog",
}: {
  presentation?: "dialog" | "reel";
  id: string;
  me: Account | null;
  locale: Locale;
  onAuth: () => void;
  initialPost?: Post;
  onReplied: () => Promise<unknown>;
  draft: string;
  onDraftChange: (value: string) => void;
}) {
  const t = copy(locale);
  const [parent, setParent] = useState<Comment | null>(null);
  const refreshComments = useRef<(() => Promise<unknown>) | null>(null);
  const ready = useCallback((refresh: (() => Promise<unknown>) | null) => {
    refreshComments.current = refresh;
  }, []);
  const {
    data: post,
    error,
    mutate: refreshPost,
  } = useSWR(["post", id, me?.id], () => api<Post>(`/posts/${id}`), {
    shouldRetryOnError: false,
    fallbackData: initialPost,
  });
  async function refresh() {
    await Promise.allSettled([
      refreshPost(),
      onReplied(),
      refreshComments.current?.() ?? Promise.resolve(),
    ]);
  }
  if (error)
    return (
      <div className="form-stack">
        <p className="form-error" role="alert">
          {errorText(error, locale)}
        </p>
        <button
          className="button button-outline"
          onClick={() => void refreshPost().catch(() => {})}
        >
          {t.retry}
        </button>
      </div>
    );
  if (!post) return <p role="status">{t.loading}…</p>;
  return (
    <div
      className={`conversation ${post.media?.length || post.gifId ? "conversation-split" : "conversation-text"} ${presentation === "reel" ? "conversation-reel" : ""}`}
    >
      {(!!post.media?.length || !!post.gifId) && (
        <div className="conversation-stage">
          {post.gifId && (
            <CatalogGif id={post.gifId} locale={locale} presentation="stage" />
          )}
          <MediaGallery
            media={post.media}
            locale={locale}
            presentation="stage"
            reel={presentation === "reel"}
            download={post.allowDownloads || me?.id === post.authorId}
            permalink={`/post/${post.id}`}
          />
        </div>
      )}
      <div className="conversation-discussion">
        <SocialPost
          post={post}
          me={me}
          locale={locale}
          hideMedia
          onOpen={() =>
            document
              .querySelector<HTMLTextAreaElement>(
                ".conversation-discussion textarea",
              )
              ?.focus()
          }
          onAuth={onAuth}
          onChanged={refresh}
        />
        <div className="conversation-comments">
          <CommentThread
            postId={id}
            postOwner={post.authorId}
            me={me}
            locale={locale}
            onReply={(comment) => {
              setParent(comment);
              requestAnimationFrame(() =>
                document
                  .querySelector<HTMLTextAreaElement>(
                    ".conversation-compose textarea",
                  )
                  ?.focus(),
              );
            }}
            onAuth={onAuth}
            onChanged={refreshPost}
            onRefreshReady={ready}
          />
        </div>
        <div className="conversation-compose">
          {me && !me.needsAgreements ? (
            <CommentComposer
              key={`${me.id}:${id}:${parent?.id ?? "root"}`}
              postId={id}
              me={me}
              locale={locale}
              parent={parent}
              onCancelParent={() => setParent(null)}
              initialBody={parent ? "" : draft}
              onDraftChange={parent ? () => {} : onDraftChange}
              onDone={refresh}
            />
          ) : (
            <button className="button button-ink" onClick={onAuth}>
              {me
                ? message(
                    locale,
                    "Review agreements to reply",
                    "Revisar acuerdos para responder",
                  )
                : t.signinToReply}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
