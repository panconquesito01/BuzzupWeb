"use client";
import { useState } from "react";
import useSWR from "swr";
import Link from "@/components/navigation/localized-link";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { api, ApiError } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { formatMessage, message } from "@/lib/i18n/messages";
import { ReportCard, type ReportItem } from "./report-card";
import { SiteSwitches } from "./site-switches";
import { ModerationLog } from "./moderation-log";
type ReportPage = { items: ReportItem[]; nextCursor: string | null };
export function ModerationPage() {
  const { locale } = useSitePreferences(),
    t = copy(locale);
  const [cursors, setCursors] = useState<string[]>([""]);
  const cursor = cursors.at(-1)!;
  const { data, error, isLoading, mutate } = useSWR(
    ["moderation-reports", cursor],
    () =>
      api<ReportPage>(
        "/moderation/reports" +
          (cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""),
      ),
    { shouldRetryOnError: false },
  );
  const [version, setVersion] = useState(0);
  async function changed() {
    setVersion((v) => v + 1);
    await mutate();
  }
  const forbidden =
    error instanceof ApiError && [401, 403].includes(error.status);
  return (
    <main id="main" className="moderation-page">
      <h1>{message(locale, "Moderation", "Moderación")}</h1>
      {isLoading && <p role="status">{t.loading}…</p>}
      {error && (
        <div className="empty-state">
          <p className="form-error" role="alert">
            {errorText(error, locale)}
          </p>
          {forbidden ? (
            <Link
              className="button button-outline"
              href={
                error.code === "moderator_two_factor_required"
                  ? "/settings?section=account"
                  : "/"
              }
            >
              {error.code === "moderator_two_factor_required"
                ? message(locale, "Open security", "Abrir seguridad")
                : message(locale, "Go to home", "Ir al inicio")}
            </Link>
          ) : (
            <button
              className="button button-outline"
              onClick={() => void mutate().catch(() => {})}
            >
              {t.retry}
            </button>
          )}
        </div>
      )}
      {data && !error && (
        <>
          <section aria-labelledby="moderation-queue">
            <h2 id="moderation-queue">
              {message(locale, "Open reports", "Denuncias abiertas")}
            </h2>
            {!data.items.length && (
              <p className="settings-muted">
                {message(
                  locale,
                  "There are no reports to review.",
                  "No hay denuncias por revisar.",
                )}
              </p>
            )}
            {data.items.map((item) => (
              <ReportCard
                key={item.id}
                item={item}
                locale={locale}
                onChanged={changed}
              />
            ))}
            <div className="moderation-pages">
              {cursors.length > 1 && (
                <button
                  className="button button-outline"
                  onClick={() => setCursors(cursors.slice(0, -1))}
                >
                  {message(locale, "Previous", "Anterior")}
                </button>
              )}
              {data.nextCursor && (
                <button
                  className="button button-outline"
                  onClick={() => setCursors([...cursors, data.nextCursor!])}
                >
                  {message(locale, "Next", "Siguiente")}
                </button>
              )}
              {cursors.length > 1 && (
                <span>
                  {formatMessage(locale, "Page {0}", "Página {0}", [
                    String(cursors.length),
                  ])}
                </span>
              )}
            </div>
          </section>
          <SiteSwitches
            locale={locale}
            onChanged={() => setVersion((v) => v + 1)}
          />
          <ModerationLog locale={locale} version={version} />
        </>
      )}
    </main>
  );
}
