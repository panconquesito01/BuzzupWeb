"use client";
import { useState, type FormEvent } from "react";
import { api, type Locale } from "@/lib/api";
import { errorText, copy } from "@/lib/copy";
import { agreementsFromForm } from "@/lib/legal-catalog";
import { RegistrationAgreements } from "./registration-agreements";
export function AgreementReview({
  locale,
  onDone,
}: {
  locale: Locale;
  onDone: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      await api("/me/agreements", {
        method: "POST",
        body: JSON.stringify({ agreements: agreementsFromForm(f), locale }),
      });
      await onDone();
    } catch (e) {
      setError(errorText(e, locale));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form-stack" onSubmit={submit}>
      <fieldset className="form-fields" disabled={busy}>
        <RegistrationAgreements locale={locale} />
      </fieldset>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button button-ink" disabled={busy}>
        {busy
          ? copy(locale).loading
          : locale === "es"
            ? "Guardar mis acuerdos"
            : "Save my agreements"}
      </button>
    </form>
  );
}
