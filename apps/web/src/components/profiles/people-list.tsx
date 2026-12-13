"use client";
import { message } from "@/lib/i18n/messages";

import Link from "@/components/navigation/localized-link";
import { useState } from "react";
import useSWRInfinite from "swr/infinite";
import { api, type Locale, type Account, type PeoplePage } from "@/lib/api";
import { errorText, copy } from "@/lib/copy";
import { Avatar } from "@/components/ui";
export function PeopleList({
  username,
  kind,
  me,
  locale,
  onChanged,
  onAuth,
}: {
  username: string;
  kind: "followers" | "following";
  me: Account | null;
  locale: Locale;
  onChanged: () => Promise<unknown>;
  onAuth: () => void;
}) {
  const [pending, setPending] = useState<string | null>(null),
    [actionError, setActionError] = useState("");
  const { data, error, isLoading, isValidating, size, setSize, mutate } =
    useSWRInfinite<PeoplePage>(
      (page, prev) =>
        page && prev?.nextOffset === null
          ? null
          : [
              "people",
              username,
              kind,
              me?.id ?? "guest",
              page ? (prev?.nextOffset ?? 0) : 0,
            ],
      ([, u, k, , offset]) =>
        api(
          `/profiles/${encodeURIComponent(String(u))}/people?kind=${k}&offset=${offset}`,
        ),
      { shouldRetryOnError: false },
    );
  const people = [
    ...new Map(
      (data?.flatMap((p) => p.items) ?? []).map((p) => [p.id, p]),
    ).values(),
  ];
  async function follow(id: string, value: boolean) {
    if (!me || me.needsAgreements) {
      onAuth();
      return;
    }
    if (pending) return;
    setPending(id);
    setActionError("");
    try {
      await api(`/relationships/${id}/follow`, {
        method: "PUT",
        body: JSON.stringify({ value }),
      });
      await mutate(
        (pages) =>
          pages?.map((p) => ({
            ...p,
            items: p.items.map((x) =>
              x.id === id ? { ...x, isFollowing: value } : x,
            ),
          })),
        { revalidate: false },
      );
      await Promise.allSettled([onChanged(), mutate()]);
    } catch (e) {
      setActionError(errorText(e, locale));
    } finally {
      setPending(null);
    }
  }
  return (
    <div className="people-list">
      {isLoading && <p role="status">{copy(locale).loading}…</p>}
      {error && (
        <div className="form-stack">
          <p className="form-error">{errorText(error, locale)}</p>
          <button
            className="button button-outline"
            onClick={() => void mutate().catch(() => {})}
          >
            {copy(locale).retry}
          </button>
        </div>
      )}
      {!isLoading && !error && !people.length && (
        <p>
          {message(
            locale,
            "No people in this list yet.",
            "Todavía no hay personas en esta lista.",
          )}
        </p>
      )}
      {people.map((p) => (
        <div className="person-row" key={p.id}>
          <Link href={`/u/${p.username}`}>
            <Avatar name={p.username} src={p.avatarUrl} />
            <span>
              <strong>{p.displayName}</strong>
              <small>@{p.username}</small>
            </span>
          </Link>
          {p.id !== me?.id && (
            <button
              className="button button-outline button-small"
              disabled={pending === p.id}
              aria-pressed={p.isFollowing}
              onClick={() => void follow(p.id, !p.isFollowing)}
            >
              {p.isFollowing ? copy(locale).following : copy(locale).follow}
            </button>
          )}
        </div>
      ))}
      {actionError && (
        <p className="form-error" role="alert">
          {actionError}
        </p>
      )}
      {data?.at(-1)?.nextOffset != null && (
        <button
          className="button button-outline"
          disabled={isValidating}
          onClick={() => void setSize(size + 1).catch(() => {})}
        >
          {copy(locale).loadMore}
        </button>
      )}
    </div>
  );
}
