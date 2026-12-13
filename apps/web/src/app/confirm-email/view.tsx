"use client";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { useSearchParams } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import Link from "@/components/navigation/localized-link";
import { Mail, Check, ArrowUpRight, ShieldCheck, RotateCw } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { AccountPage } from "@/components/auth/account-page";
import { accountCopy } from "@/components/auth/account-copy";
export function Confirmation() {
  const { locale } = useSitePreferences();
  const params = useSearchParams();
  const [status, setStatus] = useState<"ready" | "ok" | "invalid" | "network">(
      "ready",
    ),
    [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const t = copy(locale),
    a = accountCopy(locale);
  const id = params.get("accountId"),
    code = params.get("code");
  const valid =
    !!id &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      id,
    ) &&
    !!code &&
    code.length <= 4096;
  useEffect(() => {
    if (status !== "ready") heading.current?.focus({ preventScroll: true });
  }, [status]);
  async function confirm() {
    if (busy || !valid) return;
    setBusy(true);
    try {
      await api("/auth/confirm-email", {
        method: "POST",
        body: JSON.stringify({ accountId: id, code }),
      });
      setStatus("ok");
      window.history.replaceState(
        null,
        "",
        location.pathname + "?lang=" + locale,
      );
    } catch (e) {
      setStatus(
        e instanceof ApiError && e.code === "confirmation_invalid"
          ? "invalid"
          : "network",
      );
    } finally {
      setBusy(false);
    }
  }
  const success = status === "ok",
    invalid = status === "invalid" || (!valid && !success);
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
      {status === "network" && (
        <p className="form-error" role="alert">
          {errorText({ code: "service_unavailable" }, locale)}
        </p>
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
        ) : (
          <button
            className="button button-coral"
            disabled={busy}
            aria-busy={busy}
            onClick={() => void confirm()}
          >
            {busy
              ? t.loading
              : status === "network"
                ? t.retry
                : t.confirmAction}
            {status === "network" ? (
              <RotateCw size={18} />
            ) : (
              <ArrowUpRight size={18} />
            )}
          </button>
        )}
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
