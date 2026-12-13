"use client";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { useState, type FormEvent } from "react";
import Link from "@/components/navigation/localized-link";
import { ArrowUpRight, Mail, Check } from "lucide-react";
import { api } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { accountCopy } from "./account-copy";
export function RecoveryForm() {
  const { locale } = useSitePreferences();
  const t = accountCopy(locale),
    common = copy(locale);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [local, setLocal] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const data = new FormData(e.currentTarget);
    try {
      const result = await api<{ emailDelivery: string }>(
        "/auth/recover-password",
        {
          method: "POST",
          body: JSON.stringify({ email: data.get("email"), locale }),
        },
      );
      setLocal(result.emailDelivery === "local");
      setSent(true);
    } catch (e) {
      setError(errorText(e, locale));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <span
        className={`account-status-icon ${sent ? "is-success" : ""}`}
        aria-hidden="true"
      >
        {sent ? <Check /> : <Mail />}
      </span>
      <h1>{sent ? t.requestSent : t.requestTitle}</h1>
      <p className="account-description" role={sent ? "status" : undefined}>
        {sent ? (local ? t.requestLocal : t.requestSentBody) : t.requestIntro}
      </p>
      {!sent && (
        <form className="form-stack" onSubmit={submit}>
          <label>
            {common.email}
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              maxLength={254}
              disabled={busy}
            />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="button button-coral" disabled={busy}>
            {busy ? common.loading : t.requestAction}
            <ArrowUpRight size={18} />
          </button>
        </form>
      )}
      <p className="account-security">{t.requestHelp}</p>
      <Link className="account-text-link" href="/sign-in">
        {t.signin}
      </Link>
    </>
  );
}
