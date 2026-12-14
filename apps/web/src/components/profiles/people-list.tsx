"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Search, X, Users, UserPlus, UserCheck } from "lucide-react";
import useSWRInfinite from "swr/infinite";
import Link from "@/components/navigation/localized-link";
import { api, type Locale, type Account, type PeoplePage } from "@/lib/api";
import { errorText, copy } from "@/lib/copy";
import { message } from "@/lib/i18n/messages";
import { Avatar } from "@/components/ui";

type Props = {
  username: string;
  kind: "followers" | "following";
  me: Account | null;
  locale: Locale;
  onChanged: () => Promise<unknown>;
  onAuth: () => void;
  onNavigate: () => void;
};

export function PeopleList(props: Props) {
  const { locale, kind } = props;
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const term = input.trim().replace(/^@+/, "").toLocaleLowerCase("en-US");
  useEffect(() => {
    const timeout = setTimeout(() => setQuery(term), 250);
    return () => clearTimeout(timeout);
  }, [term]);
  const waiting = term !== query;
  const label =
    kind === "followers"
      ? message(locale, "Search followers", "Buscar seguidores")
      : message(locale, "Search following", "Buscar entre los seguidos");
  return (
    <div className="people-list">
      <div className="people-list-search-header">
        <div className="people-list-search">
          <Search size={19} aria-hidden="true" />
          <input
            ref={field}
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={100}
            placeholder={label}
            aria-label={label}
            aria-describedby="people-list-search-hint"
            autoComplete="off"
            spellCheck={false}
          />
          {input && (
            <button
              className="icon-button"
              aria-label={message(locale, "Clear search", "Limpiar búsqueda")}
              onClick={() => {
                setInput("");
                setQuery("");
                field.current?.focus();
              }}
            >
              <X size={17} />
            </button>
          )}
        </div>
        <p id="people-list-search-hint">
          {message(
            locale,
            "Search by username or public name.",
            "Busca por nombre de usuario o nombre público.",
          )}
        </p>
      </div>
      {waiting ? (
        <p className="people-list-search-status" role="status">
          {copy(locale).loading}…
        </p>
      ) : (
        <PeopleResults
          key={`${props.username}:${kind}:${props.me?.id ?? "guest"}:${query}`}
          {...props}
          query={query}
        />
      )}
    </div>
  );
}

// A query owns its pages and pending actions. Replacing it cannot display an older query's response.
function PeopleResults({
  username,
  kind,
  me,
  locale,
  onChanged,
  onAuth,
  onNavigate,
  query,
}: Props & { query: string }) {
  // Keep pagination local to this query visit, including when returning to an earlier term.
  const scope = useId();
  const lock = useRef(false);
  const [pending, setPending] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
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
              query,
              scope,
              page ? (prev?.nextOffset ?? 0) : 0,
            ],
      ([, u, k, , q, , offset]) => {
        const params = new URLSearchParams({
          kind: String(k),
          query: String(q),
          offset: String(offset),
        });
        return api(
          `/profiles/${encodeURIComponent(String(u))}/people?${params}`,
        );
      },
      { shouldRetryOnError: false, persistSize: false },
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
    if (lock.current) return;
    lock.current = true;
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
      lock.current = false;
      setPending(null);
    }
  }
  return (
    <div className="people-results" aria-busy={isLoading}>
      {isLoading && (
        <p className="people-list-search-status" role="status">
          {copy(locale).loading}…
        </p>
      )}
      {error && (
        <div className="people-empty">
          <p className="form-error" role="alert">
            {errorText(error, locale)}
          </p>
          <button
            className="button button-outline"
            onClick={() => void mutate().catch(() => {})}
          >
            {copy(locale).retry}
          </button>
        </div>
      )}
      {!isLoading && !error && !people.length && (
        <div className="people-empty" role="status">
          {query ? (
            <Search size={28} aria-hidden="true" />
          ) : (
            <Users size={28} aria-hidden="true" />
          )}
          <strong>
            {query
              ? message(locale, "No matching people", "No encontramos personas")
              : message(
                  locale,
                  "No people in this list yet.",
                  "Todavía no hay personas en esta lista.",
                )}
          </strong>
          {query && (
            <p>
              {message(
                locale,
                "Try another name or username.",
                "Prueba con otro nombre o usuario.",
              )}
            </p>
          )}
        </div>
      )}
      <ul className="people-rows">
        {people.map((p) => (
          <li className="person-row" key={p.id}>
            <Link href={`/u/${p.username}`} onClick={onNavigate}>
              <Avatar name={p.username} src={p.avatarUrl} />
              <span className="person-identity">
                <strong>{p.displayName}</strong>
                <small>@{p.username}</small>
                {p.bio && <span className="person-bio">{p.bio}</span>}
              </span>
            </Link>
            {p.id !== me?.id && (
              <button
                className={`button button-small ${p.isFollowing ? "button-outline" : "button-ink"}`}
                disabled={pending !== null}
                aria-pressed={p.isFollowing}
                aria-label={`${p.isFollowing ? copy(locale).following : copy(locale).follow} @${p.username}`}
                onClick={() => void follow(p.id, !p.isFollowing)}
              >
                {p.isFollowing ? (
                  <UserCheck size={15} aria-hidden="true" />
                ) : (
                  <UserPlus size={15} aria-hidden="true" />
                )}
                {p.isFollowing ? copy(locale).following : copy(locale).follow}
              </button>
            )}
          </li>
        ))}
      </ul>
      {actionError && (
        <p className="form-error" role="alert">
          {actionError}
        </p>
      )}
      {data?.at(-1)?.nextOffset != null && (
        <button
          className="button button-outline people-load-more"
          disabled={isValidating}
          onClick={() => void setSize(size + 1).catch(() => {})}
        >
          {message(locale, "Load more people", "Ver más personas")}
        </button>
      )}
    </div>
  );
}
