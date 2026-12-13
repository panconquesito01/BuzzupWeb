"use client";
import { useId, useRef, useState } from "react";
import useSWR from "swr";
import { api, type Locale } from "@/lib/api";
import { categoryName, type CategoryPage } from "@/lib/discovery";
import { copy, errorText } from "@/lib/copy";
import { formatMessage, message } from "@/lib/i18n/messages";
export function CategoryPicker({
  value,
  onChange,
  locale,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  locale: Locale;
  disabled: boolean;
}) {
  const id = useId(),
    root = useRef<HTMLDivElement>(null),
    [query, setQuery] = useState(""),
    [open, setOpen] = useState(false),
    [active, setActive] = useState(0);
  const { data, error, mutate } = useSWR(
    ["categories", query],
    () =>
      api<CategoryPage>(
        `/discovery/categories?query=${encodeURIComponent(categoryName(query))}`,
      ),
    { shouldRetryOnError: false },
  );
  const normalized = categoryName(value),
    items = (data?.items ?? []).slice(0, 8),
    exists = data?.items.some((x) => x.name === normalized),
    canCreate = normalized.length >= 2 && normalized.length <= 40 && !exists;
  const options = [
    ...items.map((x) => ({ value: x.name, label: x.name, count: x.posts })),
    ...(canCreate
      ? [
          {
            value: normalized,
            label: formatMessage(
              locale,
              "Create category “{0}”",
              "Crear categoría «{0}»",
              [normalized],
            ),
            count: null,
          },
        ]
      : []),
  ];
  function choose(selected: string) {
    onChange(selected);
    setQuery(selected);
    setOpen(false);
    setActive(0);
  }
  return (
    <div
      className="category-picker"
      ref={root}
      onBlur={(e) => {
        if (!root.current?.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <label htmlFor={id}>{copy(locale).topic}</label>
      <input
        id={id}
        value={value}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? id + "-options" : undefined}
        aria-activedescendant={
          open && options.length
            ? id + "-option-" + Math.min(active, options.length - 1)
            : undefined
        }
        disabled={disabled}
        maxLength={40}
        required
        placeholder={message(
          locale,
          "Search or create a category",
          "Busca o crea una categoría",
        )}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setQuery(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && open) {
            e.preventDefault();
            e.stopPropagation();
            setOpen(false);
          } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            if (options.length)
              setActive(
                (i) =>
                  (i + (e.key === "ArrowDown" ? 1 : -1) + options.length) %
                  options.length,
              );
          } else if (e.key === "Enter" && open) {
            e.preventDefault();
            if (options.length)
              choose(options[Math.min(active, options.length - 1)].value);
          }
        }}
      />
      {open && !!options.length && (
        <div
          className="category-options"
          role="listbox"
          id={id + "-options"}
          aria-label={copy(locale).topic}
        >
          {options.map((x, i) => (
            <button
              type="button"
              role="option"
              key={x.value + ":" + i}
              id={id + "-option-" + i}
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(x.value)}
            >
              <span>{x.label}</span>
              {x.count !== null && <small>{x.count}</small>}
            </button>
          ))}
        </div>
      )}
      <small className="form-help">
        {exists
          ? message(locale, "Existing category", "Categoría existente")
          : message(
              locale,
              "Choose an existing category or type a new one. It is created when you publish.",
              "Selecciona una categoría existente o escribe una nueva. Se crea al publicar.",
            )}
        {value && <> · {normalized}</>}
      </small>
      {error && (
        <div className="form-help">
          {errorText(error, locale)}{" "}
          <button type="button" onClick={() => void mutate()}>
            {copy(locale).retry}
          </button>
        </div>
      )}
    </div>
  );
}
