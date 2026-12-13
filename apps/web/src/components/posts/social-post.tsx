"use client";
import { message } from "@/lib/i18n/messages";

import { useState } from "react";
import { api, type Post, type Account, type Locale } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { postEditPatch } from "@/lib/post-edits";
import { PostCard } from "@/components/post-card";
export function SocialPost({
  post,
  me,
  locale,
  onOpen,
  onChanged,
  onAuth,
  hideMedia = false,
}: {
  post: Post;
  me: Account | null;
  locale: Locale;
  onOpen: (mediaIndex?: number) => void;
  onChanged: () => Promise<unknown>;
  onAuth: () => void;
  hideMedia?: boolean;
}) {
  const [notice, setNotice] = useState("");
  const [patch, setPatch] = useState<Partial<Post>>({}),
    [pending, setPending] = useState<string | null>(null),
    [error, setError] = useState("");
  const p = {
    ...post,
    ...((post.revision ?? 0) > (patch.revision ?? Number.MAX_SAFE_INTEGER)
      ? {}
      : patch),
  };
  const t = copy(locale);
  async function toggle(field: "isLiked" | "isSaved" | "isReposted") {
    if (!me || me.needsAgreements) {
      onAuth();
      return;
    }
    if (pending) return;
    const value = !p[field];
    const before = { ...patch };
    const update: Partial<Post> = { [field]: value };
    if (field === "isLiked")
      update.likes = Math.max(0, p.likes + (value ? 1 : -1));
    if (field === "isReposted")
      update.reposts = Math.max(0, p.reposts + (value ? 1 : -1));
    setPatch({ ...patch, ...update });
    setPending(field);
    setError("");
    try {
      await api(
        `/posts/${p.id}/${field === "isLiked" ? "like" : field === "isSaved" ? "saved" : "repost"}`,
        { method: "PUT", body: JSON.stringify({ value }) },
      );
      await Promise.allSettled([onChanged()]);
    } catch (e) {
      setPatch(before);
      setError(errorText(e, locale));
    } finally {
      setPending(null);
    }
  }
  async function follow() {
    if (!me || me.needsAgreements) {
      onAuth();
      return;
    }
    if (pending) return;
    setPending("follow");
    try {
      await api(`/relationships/${p.authorId}/follow`, {
        method: "PUT",
        body: JSON.stringify({ value: !p.isFollowing }),
      });
      setPatch({ ...patch, isFollowing: !p.isFollowing });
      await Promise.allSettled([onChanged()]);
    } catch (e) {
      setError(errorText(e, locale));
    } finally {
      setPending(null);
    }
  }
  async function remove() {
    if (!confirm(t.withdrawConfirm)) return;
    try {
      await api(`/posts/${p.id}`, { method: "DELETE" });
      await onChanged();
    } catch (e) {
      setError(errorText(e, locale));
    }
  }
  async function copyLink() {
    const url = `${location.origin}/post/${p.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setNotice(message(locale, "Link copied", "Enlace copiado"));
    } catch {
      setError(
        message(locale, "Copy this link: ", "Copia este enlace: ") + url,
      );
    }
  }
  async function downloads() {
    try {
      await api(`/posts/${p.id}/downloads`, {
        method: "PUT",
        body: JSON.stringify({ value: !p.allowDownloads }),
      });
      setPatch({ ...patch, allowDownloads: !p.allowDownloads });
      await Promise.allSettled([onChanged()]);
    } catch (e) {
      setError(errorText(e, locale));
    }
  }
  return (
    <div>
      <PostCard
        onEdited={(saved) => {
          setPatch((current) => ({ ...current, ...postEditPatch(saved) }));
          setNotice(message(locale, "Post updated", "Publicación actualizada"));
          void onChanged().catch(() => {});
        }}
        hideMedia={hideMedia}
        post={p}
        me={me}
        locale={locale}
        onOpen={onOpen}
        onLike={() => void toggle("isLiked")}
        onSave={() => void toggle("isSaved")}
        onRepost={() => void toggle("isReposted")}
        onFollow={() => void follow()}
        onShare={() => void copyLink()}
        onRemove={() => void remove()}
        onDownloads={() => void downloads()}
        likePending={pending === "isLiked"}
        savePending={pending === "isSaved"}
        repostPending={pending === "isReposted"}
        followPending={pending === "follow"}
      />
      {notice && (
        <p className="post-status" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
