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
import Link from "@/components/navigation/localized-link";
import { SocialPost } from "./posts/social-post";
import { MediaGallery } from "./media/media-gallery";
import { CatalogGif } from "./gifs/catalog-gif";
import {
  MediaViewerContext,
  type CommentMediaSelection,
} from "./media/media-viewer-context";
import { ArrowLeft } from "lucide-react";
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
  initialMediaIndex,
  onMediaIndexChange,
  onWithdrawn,
}: {
  presentation?: "dialog" | "reel";
  initialMediaIndex?: number;
  onMediaIndexChange?: (index: number) => void;
  onWithdrawn?: () => void;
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
  const [withdrawn, setWithdrawn] = useState(false);
  const [attachment, setAttachment] = useState<
    (CommentMediaSelection & { revision: number }) | null
  >(null);
  const [parent, setParent] = useState<Comment | null>(null);
  const openAttachment = useCallback(
    (selection: CommentMediaSelection) =>
      setAttachment((old) => ({
        ...selection,
        revision: (old?.revision ?? 0) + 1,
      })),
    [],
  );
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
  if (withdrawn)
    return (
      <div className="post-withdrawn-state" role="status">
        <h3>{message(locale, "Post withdrawn", "Publicación retirada")}</h3>
        <Link className="button button-outline" href="/">
          {message(locale, "Back to feed", "Volver al feed")}
        </Link>
      </div>
    );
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
  const source = attachment ?? {
    media: post.media ?? [],
    gifId: post.gifId,
    index: initialMediaIndex,
    allowDownloads: post.allowDownloads || me?.id === post.authorId,
  };
  return (
    <MediaViewerContext.Provider value={openAttachment}>
      <div
        className={`conversation ${source.media.length || source.gifId ? "conversation-split" : "conversation-text"} ${presentation === "reel" ? "conversation-reel" : ""}`}
      >
        {(!!source.media.length || !!source.gifId) && (
          <div className="conversation-stage">
            {attachment && (
              <button
                type="button"
                className="media-return-post"
                onClick={() => setAttachment(null)}
              >
                <ArrowLeft size={16} />
                {message(locale, "Back to post", "Volver a la publicación")}
              </button>
            )}
            {source.gifId && (
              <CatalogGif
                key={source.gifId}
                id={source.gifId}
                locale={locale}
                presentation="stage"
              />
            )}
            <MediaGallery
              key={
                attachment
                  ? attachment.commentId + ":" + attachment.revision
                  : "post"
              }
              media={source.media}
              locale={locale}
              presentation="stage"
              initialIndex={source.index}
              onIndexChange={(index) => {
                if (attachment)
                  setAttachment((current) =>
                    current ? { ...current, index } : null,
                  );
                else onMediaIndexChange?.(index);
              }}
              autofocus={source.index !== undefined}
              reel={presentation === "reel"}
              download={source.allowDownloads}
              permalink={`/post/${post.id}`}
            />
          </div>
        )}
        <div className="conversation-discussion">
          <SocialPost
            onWithdrawn={() => {
              setWithdrawn(true);
              onWithdrawn?.();
            }}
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
              totalCount={post.replies}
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
    </MediaViewerContext.Provider>
  );
}
