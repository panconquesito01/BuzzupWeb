"use client";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { clearAccountLink, useAccountLink } from "@/lib/account-link";
import { useState, useRef, useEffect, type FormEvent } from "react";
import Link from "@/components/navigation/localized-link";
import { Mail, Check, ArrowUpRight, ShieldCheck } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { AccountPage } from "@/components/auth/account-page";
import { PasswordField } from "@/components/auth/password-field";
import { LocalizedLoading } from "@/components/navigation/localized-loading";
import { message } from "@/lib/i18n/messages";
import { accountCopy } from "@/components/auth/account-copy";
export function Confirmation() {
  const { locale } = useSitePreferences();
  const [status, setStatus] = useState<"ready" | "ok" | "invalid">("ready"),
    [replacing, setReplacing] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const t = copy(locale),
    a = accountCopy(locale);
  const { loading, id, code, valid } = useAccountLink();
  useEffect(() => {
    if (status !== "ready") heading.current?.focus({ preventScroll: true });
  }, [status]);
  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !valid) return;
    const password = new FormData(event.currentTarget).get("password");
    setBusy(true);
    setError("");
    try {
      await api("/auth/confirm-email", {
        method: "POST",
        body: JSON.stringify({
          accountId: id,
          code,
          password,
          replacePassword: replacing,
        }),
      });
      setStatus("ok");
      clearAccountLink(locale);
    } catch (e) {
      if (e instanceof ApiError && e.code === "confirmation_invalid")
        setStatus("invalid");
      else setError(errorText(e, locale));
    } finally {
      setBusy(false);
    }
  }
  const success = status === "ok",
    invalid = status === "invalid" || (!valid && !success);
  if (loading)
    return (
      <AccountPage locale={locale}>
        <LocalizedLoading />
      </AccountPage>
    );
  return (
    <AccountPage locale={locale}>
      <span
        className={`account-status-icon ${success ? "is-success" : invalid ? "is-unavailable" : ""}`}
        aria-hidden="true"
      >
        {success ? <Check size={30} /> : <Mail size={30} />}
      </span>
      <h1 ref={heading} tabIndex={-1}>
        {success
          ? a.confirmSuccess
          : invalid
            ? status === "invalid"
              ? t.confirmError
              : a.confirmMissing
            : a.confirmReady}
      </h1>
      <p className="account-description" role="status" aria-live="polite">
        {success
          ? t.confirmed
          : invalid
            ? status === "invalid"
              ? a.confirmInvalidBody
              : a.confirmMissingBody
            : a.confirmIntro}
      </p>
      {!success && !invalid && (
        <form className="form-stack" onSubmit={confirm}>
          <PasswordField
            key={replacing ? "new" : "current"}
            id="confirm-password"
            name="password"
            label={
              replacing
                ? a.newPassword
                : message(
                    locale,
                    "Password you registered with",
                    "Contraseña con la que te registraste",
                  )
            }
            hint={
              replacing
                ? t.passwordHint
                : message(
                    locale,
                    "This proves that the account is yours, not only the email.",
                    "Así comprobamos que la cuenta es tuya, no solo el correo.",
                  )
            }
            locale={locale}
            autoComplete={replacing ? "new-password" : "current-password"}
            required
            minLength={replacing ? 15 : 1}
            maxLength={128}
            disabled={busy}
          />
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="button button-coral" disabled={busy}>
            {busy ? t.loading : t.confirmAction}
            <ArrowUpRight size={18} />
          </button>
          <button
            type="button"
            className="resend-link"
            disabled={busy}
            onClick={() => {
              setReplacing(!replacing);
              setError("");
            }}
          >
            {replacing
              ? message(
                  locale,
                  "Use my registration password",
                  "Usar mi contraseña de registro",
                )
              : message(
                  locale,
                  "I don't remember it or didn't choose it: set a new one",
                  "No la recuerdo o no la elegí yo: crear una nueva",
                )}
          </button>
        </form>
      )}
      <div className="account-action-group">
        {success ? (
          <Link className="button button-coral" href="/sign-in">
            {a.signin}
            <ArrowUpRight size={18} />
          </Link>
        ) : invalid ? (
          <Link className="button button-coral" href="/sign-in">
            {a.resend}
            <ArrowUpRight size={18} />
          </Link>
        ) : null}
        {success && (
          <Link className="account-text-link" href="/recover-password">
            {a.forgot}
          </Link>
        )}
      </div>
      <div className="account-security">
        <ShieldCheck size={18} />
        <span>{success ? a.confirmSuccessBody : a.confirmNote}</span>
      </div>
    </AccountPage>
  );
}
