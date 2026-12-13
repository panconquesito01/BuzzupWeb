"use client";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useSWRConfig } from "swr";
import Link from "@/components/navigation/localized-link";
import { Check, KeyRound } from "lucide-react";
import { api } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { accountCopy } from "./account-copy";
import { PasswordField } from "./password-field";
export function ResetPasswordForm() {
  const { locale } = useSitePreferences();
  const { mutate } = useSWRConfig();
  const params = useSearchParams();
  const t = accountCopy(locale),
    common = copy(locale);
  const [busy, setBusy] = useState(false),
    [done, setDone] = useState(false),
    [error, setError] = useState("");
  const id = params.get("accountId"),
    code = params.get("code");
  const valid =
    !!id &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      id,
    ) &&
    !!code &&
    code.length <= 4096;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !valid) return;
    const f = new FormData(e.currentTarget);
    if (f.get("password") !== f.get("repeat")) {
      setError(t.mismatch);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          accountId: id,
          code,
          password: f.get("password"),
        }),
      });
      await mutate("account", null, { revalidate: false });
      setDone(true);
      window.history.replaceState(
        null,
        "",
        location.pathname + "?lang=" + locale,
      );
    } catch (e) {
      setError(errorText(e, locale));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <span
        className={`account-status-icon ${done ? "is-success" : ""}`}
        aria-hidden="true"
      >
        {done ? <Check /> : <KeyRound />}
      </span>
      <h1>{done ? t.resetSuccess : t.resetTitle}</h1>
      <p className="account-description" role={done ? "status" : undefined}>
        {done ? t.resetSuccessBody : valid ? t.resetIntro : t.resetInvalid}
      </p>
      {!done && valid && (
        <form className="form-stack" onSubmit={submit}>
          <PasswordField
            id="new-password"
            name="password"
            label={t.newPassword}
            hint={common.passwordHint}
            locale={locale}
            autoComplete="new-password"
            required
            minLength={15}
            maxLength={128}
            disabled={busy}
          />
          <PasswordField
            id="repeat-password"
            name="repeat"
            label={t.repeatPassword}
            locale={locale}
            autoComplete="new-password"
            required
            minLength={15}
            maxLength={128}
            disabled={busy}
          />
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="button button-coral" disabled={busy}>
            {busy ? common.loading : t.resetAction}
          </button>
        </form>
      )}
      {done ? (
        <Link className="button button-coral" href="/sign-in">
          {t.signin}
        </Link>
      ) : (
        <Link className="account-text-link" href="/recover-password">
          {t.resend}
        </Link>
      )}
    </>
  );
}
