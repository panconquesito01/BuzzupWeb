"use client";
import { message } from "@/lib/i18n/messages";

import Link from "@/components/navigation/localized-link";
import useSWR from "swr";
import { api, type Profile, type Locale } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { Avatar } from "@/components/ui";
export function PeopleResults({
  query,
  locale,
  viewer,
}: {
  query: string;
  locale: Locale;
  viewer: string;
}) {
  const { data, error, mutate } = useSWR(
    query.trim() && !query.startsWith("#")
      ? ["people-search", query, viewer]
      : null,
    () =>
      api<Profile[]>(`/discovery/people?query=${encodeURIComponent(query)}`),
    { shouldRetryOnError: false },
  );
  if (!query.trim() || query.startsWith("#")) return null;
  return (
    <section className="people-search">
      <h2>{message(locale, "People", "Personas")}</h2>
      {error && (
        <p>
          {errorText(error, locale)}{" "}
          <button onClick={() => void mutate()}>{copy(locale).retry}</button>
        </p>
      )}
      {!data && !error && <p role="status">{copy(locale).loading}…</p>}
      {data?.length === 0 && (
        <p className="muted">
          {message(
            locale,
            "No matching usernames.",
            "No hay usuarios con ese nombre.",
          )}
        </p>
      )}
      <div>
        {data?.map((p) => (
          <Link key={p.id} href={`/u/${p.username}`}>
            <Avatar name={p.username} src={p.avatarUrl} size="small" />
            <span>
              <strong>{p.displayName}</strong>
              <small>@{p.username}</small>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
