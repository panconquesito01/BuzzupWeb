"use client";
import { message } from "@/lib/i18n/messages";

import { useRef, useState } from "react";
import useSWR from "swr";
import { api, type Locale } from "@/lib/api";
import { copy } from "@/lib/copy";
import type { TrendLabel } from "@/lib/discovery";
export function HashtagEditor({
  value,
  onChange,
  disabled,
  locale,
  hasAttachment,
}: {
  value: string;
  onChange: (s: string) => void;
  disabled: boolean;
  locale: Locale;
  hasAttachment: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null),
    [caret, setCaret] = useState(value.length),
    [active, setActive] = useState(0),
    [dismissed, setDismissed] = useState(false);
  const match = value
      .slice(0, caret)
      .match(/(?:^|[^\p{L}\p{M}\p{N}_])#([\p{L}\p{M}\p{N}_]*)$/u),
    term = match?.[1] ?? "";
  const { data } = useSWR(
    ["hashtag-suggestions", term],
    () =>
      api<TrendLabel[]>(
        `/discovery/hashtags?query=${encodeURIComponent(term)}`,
      ),
    { shouldRetryOnError: false },
  );
  const suggestions = data ?? [],
    open = !!match && !dismissed && suggestions.length > 0;
  function insert(name: string) {
    const element = ref.current;
    const start = match ? caret - term.length - 1 : caret;
    const addition = "#" + name + " ";
    const text =
      value.slice(0, start) +
      (match
        ? ""
        : start > 0 && !/\s$/.test(value.slice(0, start))
          ? " "
          : "") +
      addition +
      value.slice(caret);
    if (text.length > 10000) return;
    onChange(text);
    setDismissed(true);
    requestAnimationFrame(() => {
      element?.focus();
      const pos = text.length - (value.length - caret);
      element?.setSelectionRange(pos, pos);
      setCaret(pos);
    });
  }
  return (
    <div className="hashtag-editor">
      <label className="sr-only" htmlFor="post-body">
        {copy(locale).content}
      </label>
      <textarea
        ref={ref}
        id="post-body"
        name="body"
        className="compose-text"
        rows={5}
        maxLength={10000}
        value={value}
        required={!hasAttachment}
        disabled={disabled}
        placeholder={copy(locale).write}
        aria-autocomplete="list"
        aria-controls={open ? "hashtag-options" : undefined}
        aria-activedescendant={
          open
            ? `hashtag-option-${Math.min(active, suggestions.length - 1)}`
            : undefined
        }
        onChange={(e) => {
          onChange(e.target.value);
          setCaret(e.target.selectionStart);
          setDismissed(false);
          setActive(0);
        }}
        onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
        onKeyDown={(e) => {
          if (!open) return;
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            setDismissed(true);
          } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setActive(
              (i) =>
                (i + (e.key === "ArrowDown" ? 1 : -1) + suggestions.length) %
                suggestions.length,
            );
          } else if (e.key === "Enter") {
            e.preventDefault();
            insert(suggestions[Math.min(active, suggestions.length - 1)].name);
          }
        }}
      />
      {open && (
        <div
          role="listbox"
          id="hashtag-options"
          aria-label={message(
            locale,
            "Hashtag suggestions",
            "Sugerencias de hashtags",
          )}
        >
          {suggestions.map((x, i) => (
            <button
              type="button"
              role="option"
              aria-selected={i === active}
              id={`hashtag-option-${i}`}
              key={x.name}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insert(x.name)}
            >
              #{x.name}
              <small>{x.posts}</small>
            </button>
          ))}
        </div>
      )}
      {!match && !!suggestions.length && (
        <div className="compose-trending-tags">
          <span>
            {message(locale, "Trending in BuzzUp", "En tendencia en BuzzUp")}
          </span>
          {suggestions.slice(0, 5).map((x) => (
            <button
              disabled={disabled}
              type="button"
              key={x.name}
              onClick={() => insert(x.name)}
            >
              #{x.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
