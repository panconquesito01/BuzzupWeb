"use client";
import { message } from "@/lib/i18n/messages";

import { useRef, useState, type FormEvent } from "react";
import { useSWRConfig } from "swr";
import { api, type Account, type Locale } from "@/lib/api";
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
  const lock = useRef(false);
  const { mutate } = useSWRConfig();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current) return;
    const agreements = agreementsFromForm(new FormData(e.currentTarget));
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await api("/me/agreements", {
        method: "POST",
        body: JSON.stringify({ agreements, locale }),
      });
      await mutate<Account | null>(
        "account",
        (account) =>
          account ? { ...account, needsAgreements: false } : account,
        { revalidate: false },
      );
      await onDone();
    } catch (e) {
      setError(errorText(e, locale));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <form className="form-stack" onSubmit={submit}>
      <fieldset className="form-fields" disabled={busy}>
        <RegistrationAgreements locale={locale} review />
      </fieldset>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button button-ink" disabled={busy}>
        {busy
          ? copy(locale).loading
          : message(locale, "Save my agreements", "Guardar mis acuerdos")}
      </button>
    </form>
  );
}
