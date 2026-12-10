"use client";
import { useEffect, useRef, useState } from "react";
import useSWRInfinite from "swr/infinite";
import {
  api,
  type Account,
  type Locale,
  type Comment,
  type CommentPage,
} from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { CommentItem } from "./comment-item";
export function CommentThread({
  postId,
  postOwner,
  me,
  locale,
  onReply,
  onAuth,
  onChanged,
  onRefreshReady,
}: {
  postId: string;
  postOwner: string;
  me: Account | null;
  locale: Locale;
  onReply: (c: Comment) => void;
  onAuth: () => void;
  onChanged: () => Promise<unknown>;
  onRefreshReady: (refresh: (() => Promise<unknown>) | null) => void;
}) {
  const viewer = me?.id ?? "guest";
  const { data, error, isLoading, isValidating, size, setSize, mutate } =
    useSWRInfinite<CommentPage>(
      (page, previous) =>
        page && !previous?.nextCursor
          ? null
          : [
              "comments",
              postId,
              viewer,
              page ? (previous?.nextCursor ?? "") : "",
            ],
      ([, id, , cursor]) => {
        const params = new URLSearchParams();
        if (cursor) params.set("cursor", String(cursor));
        return api<CommentPage>(
          `/posts/${id}/comments${params.size ? `?${params}` : ""}`,
        );
      },
      { shouldRetryOnError: false },
    );
  useEffect(() => {
    onRefreshReady(() => mutate());
    return () => onRefreshReady(null);
  }, [mutate, onRefreshReady]);
  const [formError, setFormError] = useState(""),
    [pending, setPending] = useState<string[]>([]);
  const locks = useRef(new Set<string>());
  const items = [
    ...new Map(
      (data?.flatMap((p) => p.items) ?? []).map((c) => [c.id, c]),
    ).values(),
  ];
  const ids = new Set(items.map((c) => c.id));
  async function action(c: Comment, run: () => Promise<unknown>) {
    if (!me || me.needsAgreements) {
      onAuth();
      return false;
    }
    if (locks.current.has(c.id)) return false;
    locks.current.add(c.id);
    setPending([...locks.current]);
    setFormError("");
    try {
      await run();
      await Promise.allSettled([mutate(), onChanged()]);
      return true;
    } catch (e) {
      setFormError(errorText(e, locale));
      return false;
    } finally {
      locks.current.delete(c.id);
      setPending([...locks.current]);
    }
  }
  function render(c: Comment): React.ReactNode {
    const children = items.filter((x) => x.parentId === c.id);
    return (
      <CommentItem
        key={c.id}
        comment={c}
        me={me}
        postOwner={postOwner}
        locale={locale}
        pending={pending.includes(c.id)}
        onReply={(c) => {
          if (!me || me.needsAgreements) onAuth();
          else onReply(c);
        }}
        onLike={(c) =>
          void action(c, () =>
            api(`/comments/${c.id}/like`, {
              method: "PUT",
              body: JSON.stringify({ value: !c.isLiked }),
            }),
          )
        }
        onEdit={(c, body) =>
          action(c, () =>
            api(`/comments/${c.id}`, {
              method: "PUT",
              body: JSON.stringify({ body, revision: c.revision }),
            }),
          )
        }
        onRemove={(c) => {
          if (
            confirm(
              locale === "es"
                ? "¿Eliminar este comentario? El hilo se conservará sin su texto."
                : "Delete this comment? The thread will remain without its text.",
            )
          )
            void action(c, () =>
              api(`/comments/${c.id}`, { method: "DELETE" }),
            );
        }}
      >
        {children.length ? children.map(render) : null}
      </CommentItem>
    );
  }
  return (
    <section className="comment-thread" aria-busy={isLoading}>
      <h3>{locale === "es" ? "Comentarios" : "Comments"}</h3>
      {isLoading && <p role="status">{copy(locale).loading}…</p>}
      {error ? (
        <div className="form-stack">
          <p className="form-error">{errorText(error, locale)}</p>
          <button
            className="button button-outline"
            onClick={() => void mutate().catch(() => {})}
          >
            {copy(locale).retry}
          </button>
        </div>
      ) : !isLoading && !items.length ? (
        <p className="muted">{copy(locale).firstReply}</p>
      ) : (
        items.filter((c) => !c.parentId || !ids.has(c.parentId)).map(render)
      )}
      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}
      {data?.at(-1)?.nextCursor && (
        <button
          className="button button-outline"
          disabled={isValidating}
          onClick={() => void setSize(size + 1).catch(() => {})}
        >
          {locale === "es" ? "Ver más comentarios" : "Load more comments"}
        </button>
      )}
    </section>
  );
}
