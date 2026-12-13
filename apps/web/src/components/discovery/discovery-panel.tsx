"use client";
import { message } from "@/lib/i18n/messages";

import { useState } from "react";
import Link from "@/components/navigation/localized-link";
import useSWR from "swr";
import { Hash, TrendingUp } from "lucide-react";
import { api, type Locale } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import type { CategoryPage, DiscoverySnapshot } from "@/lib/discovery";
export function DiscoveryPanel({
  locale,
  onCategory,
}: {
  locale: Locale;
  onCategory: (s: string) => void;
}) {
  const [expanded, setExpanded] = useState(false),
    [offset, setOffset] = useState(0),
    [previous, setPrevious] = useState<CategoryPage["items"]>([]),
    [query, setQuery] = useState("");
  const { data, error, mutate } = useSWR(
    "discovery",
    () => api<DiscoverySnapshot>("/discovery/trending"),
    { refreshInterval: 60000, shouldRetryOnError: false },
  );
  const {
    data: all,
    error: allError,
    mutate: retryAll,
  } = useSWR(
    expanded ? ["category-directory", query, offset] : null,
    () =>
      api<CategoryPage>(
        `/discovery/categories?query=${encodeURIComponent(query)}&offset=${offset}`,
      ),
    { shouldRetryOnError: false },
  );
  const categories = expanded
    ? [...previous, ...(all?.items ?? [])]
    : data?.categories;
  return (
    <section className="rail-section discovery-panel">
      <div className="section-heading">
        <h2>{copy(locale).topics}</h2>
        <TrendingUp size={18} />
      </div>
      <p className="discovery-period">
        {expanded
          ? message(
              locale,
              "All public categories",
              "Todas las categorías públicas",
            )
          : message(
              locale,
              "Top 10 · last 24 hours",
              "Top 10 · últimas 24 horas",
            )}
      </p>
      {expanded && (
        <input
          aria-label={message(locale, "Search categories", "Buscar categorías")}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOffset(0);
            setPrevious([]);
          }}
          placeholder={message(
            locale,
            "Find a category",
            "Encuentra una categoría",
          )}
        />
      )}
      {(error || allError) && (
        <p role="alert">
          {errorText(error ?? allError, locale)}{" "}
          <button onClick={() => void (expanded ? retryAll() : mutate())}>
            {copy(locale).retry}
          </button>
        </p>
      )}
      <ol className="category-ranking">
        {categories?.map((x, i) => (
          <li key={x.name}>
            <button onClick={() => onCategory(x.name)}>
              <span className="category-rank">
                {expanded ? <Hash size={15} /> : i + 1}
              </span>
              <span>
                <strong>{x.name}</strong>
                <small>
                  {new Intl.NumberFormat(locale).format(x.posts)}{" "}
                  {message(locale, "posts", "publicaciones")} · {x.authors}{" "}
                  {message(locale, "authors", "autores")}
                </small>
              </span>
            </button>
          </li>
        ))}
      </ol>
      {categories?.length === 0 && (
        <p className="muted">
          {message(
            locale,
            "No public activity yet. Create a post to start a category.",
            "Aún no hay actividad pública. Crea una publicación para iniciar una categoría.",
          )}
        </p>
      )}
      {!categories && !error && !allError && (
        <p role="status">{copy(locale).loading}…</p>
      )}
      {expanded &&
        all?.nextOffset !== null &&
        all?.nextOffset !== undefined && (
          <button
            className="discovery-more"
            onClick={() => {
              setPrevious(categories ?? []);
              setOffset(all.nextOffset!);
            }}
          >
            {message(locale, "Load more", "Cargar más")}
          </button>
        )}
      <button
        className="discovery-more"
        aria-expanded={expanded}
        onClick={() => {
          setExpanded(!expanded);
          setOffset(0);
          setPrevious([]);
        }}
      >
        {expanded
          ? message(locale, "Back to top 10", "Volver al top 10")
          : message(locale, "See all categories", "Ver todas las categorías")}
      </button>
      {!!data?.hashtags.length && (
        <div className="hashtag-trends">
          <h3>
            {message(locale, "Trending hashtags", "Hashtags en tendencia")}
          </h3>
          {data.hashtags.map((x) => (
            <Link
              key={x.name}
              href={`/?query=${encodeURIComponent("#" + x.name)}`}
            >
              #{x.name}
              <small>{x.posts}</small>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
