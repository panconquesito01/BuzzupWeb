"use client";
import { message } from "@/lib/i18n/messages";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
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
  const search = useSearchParams(),
    rawLinked = search.get("comment"),
    linkedId =
      rawLinked && /^[0-9a-f-]{36}$/i.test(rawLinked) ? rawLinked : null,
    focused = useRef<string | null>(null);
  const { data: linked, error: linkedError } = useSWR(
    linkedId ? ["linked-comment", postId, linkedId, viewer] : null,
    () => api<Comment>(`/comments/${linkedId}?postId=${postId}`),
    { shouldRetryOnError: false },
  );
  useEffect(() => {
    if (linked && focused.current !== linked.id) {
      requestAnimationFrame(() => {
        const element = document.getElementById(`comment-${linked.id}`);
        if (element) {
          element.dataset.linked = "true";
          element.scrollIntoView({ block: "center" });
          element.focus({ preventScroll: true });
          focused.current = linked.id;
        }
      });
    }
  }, [linked]);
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
      [
        ...(data?.flatMap((p) => p.items) ?? []),
        ...(linked ? [linked] : []),
      ].map((c) => [c.id, c]),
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
        postId={postId}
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
              message(
                locale,
                "Delete this comment? The thread will remain without its text.",
                "¿Eliminar este comentario? El hilo se conservará sin su texto.",
              ),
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
      <h3>{message(locale, "Comments", "Comentarios")}</h3>
      {linkedError && (
        <p className="form-error" role="alert">
          {errorText(linkedError, locale)}
        </p>
      )}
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
          {message(locale, "Load more comments", "Ver más comentarios")}
        </button>
      )}
    </section>
  );
}
