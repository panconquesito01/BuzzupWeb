"use client";
import { Check, FileCheck2, ArrowUpRight } from "lucide-react";
import useSWR from "swr";
import { api, type Account, type Locale } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { message } from "@/lib/i18n/messages";
import { locales } from "@/lib/i18n/locales";
import { requiredDocuments } from "@/lib/legal-catalog";
import Link from "@/components/navigation/localized-link";
import { AgreementReview } from "@/components/legal/agreement-review";
type Receipt = {
  version: string;
  contentHash: string;
  locale: string;
  acceptedAt: string;
  terms: boolean;
  privacyRead: boolean;
  dataAuthorization: boolean;
  community: boolean;
};
export function SettingsAgreements({
  me,
  locale,
  onChanged,
}: {
  me: Account;
  locale: Locale;
  onChanged: () => Promise<unknown>;
}) {
  const { data, error, isLoading, mutate } = useSWR(
    ["agreements", me.id],
    () => api<Receipt[]>("/me/agreements"),
    { shouldRetryOnError: false },
  );
  return (
    <div className="settings-panel-body">
      {!me.needsAgreements && (
        <p className="agreement-saved-status" role="status">
          <Check size={18} aria-hidden="true" />
          {message(
            locale,
            "Legal agreements saved",
            "Acuerdos legales guardados",
          )}
        </p>
      )}
      {me.needsAgreements && (
        <AgreementReview
          locale={locale}
          onDone={async () => {
            await Promise.allSettled([onChanged(), mutate()]);
          }}
        />
      )}
      <Link className="settings-text-link" href="/legal">
        {message(locale, "Open legal center", "Abrir centro legal")}
        <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
      {isLoading && <p role="status">{copy(locale).loading}…</p>}
      {error && (
        <div className="settings-load-error">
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
      {!isLoading && !error && data?.length === 0 && (
        <p className="settings-muted">
          {message(
            locale,
            "No acceptance history is available yet.",
            "Todavía no hay un historial de aceptaciones disponible.",
          )}
        </p>
      )}
      {data?.map((r, i) => (
        <article className="settings-receipt" key={r.contentHash + i}>
          <div className="settings-receipt-heading">
            <FileCheck2 size={20} aria-hidden="true" />
            <strong>{r.version}</strong>
            <time dateTime={r.acceptedAt}>
              {new Intl.DateTimeFormat(locale, {
                dateStyle: "medium",
                timeStyle: "short",
              }).format(new Date(r.acceptedAt))}
            </time>
          </div>
          <ul className="saved-agreement-list">
            {requiredDocuments.map(
              (d, j) =>
                [r.terms, r.privacyRead, r.dataAuthorization, r.community][
                  j
                ] && (
                  <li key={d.field}>
                    <Check size={15} aria-hidden="true" />
                    <span>{message(locale, d.en, d.es)}</span>
                  </li>
                ),
            )}
          </ul>
          <p className="settings-muted">
            {message(locale, "Language", "Idioma")}:{" "}
            {locales.find((l) => l.code === r.locale)?.name ?? r.locale}
          </p>
          <details>
            <summary>
              {message(locale, "Receipt details", "Detalles del comprobante")}
            </summary>
            <code>
              {"SHA-256: "}
              {r.contentHash}
            </code>
          </details>
        </article>
      ))}
    </div>
  );
}
