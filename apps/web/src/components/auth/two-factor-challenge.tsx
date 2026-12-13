"use client";
import { message } from "@/lib/i18n/messages";

import { useRef, useState, type FormEvent } from "react";
import { ShieldCheck } from "lucide-react";
import { api, type Locale } from "@/lib/api";
import { errorText } from "@/lib/copy";
export function TwoFactorChallenge({
  locale,
  onDone,
  onCancel,
}: {
  locale: Locale;
  onDone: () => Promise<void>;
  onCancel: () => void;
}) {
  const [recovery, setRecovery] = useState(false),
    [code, setCode] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    lock = useRef(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await api("/auth/two-factor", {
        method: "POST",
        body: JSON.stringify({ code, recovery }),
      });
      setCode("");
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
      <div className="two-factor-heading">
        <ShieldCheck size={30} />
        <h2>{message(locale, "One more step", "Un paso más")}</h2>
        <p>
          {recovery
            ? message(
                locale,
                "Enter one unused recovery code. It will only work once.",
                "Escribe un código de recuperación sin usar. Solo funcionará una vez.",
              )
            : message(
                locale,
                "Enter the code from your authenticator app.",
                "Escribe el código de tu aplicación autenticadora.",
              )}
        </p>
      </div>
      <label>
        {recovery
          ? message(locale, "Recovery code", "Código de recuperación")
          : message(locale, "Authenticator code", "Código del autenticador")}
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="one-time-code"
          inputMode={recovery ? "text" : "numeric"}
          maxLength={30}
          required
          disabled={busy}
          autoFocus
        />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button button-ink" disabled={busy}>
        {busy
          ? message(locale, "Verifying…", "Verificando…")
          : message(locale, "Verify and sign in", "Verificar y entrar")}
      </button>
      <button
        type="button"
        className="resend-link"
        disabled={busy}
        onClick={() => {
          setRecovery((v) => !v);
          setCode("");
          setError("");
        }}
      >
        {recovery
          ? message(locale, "Use my authenticator", "Usar mi autenticador")
          : message(
              locale,
              "Use a recovery code",
              "Usar un código de recuperación",
            )}
      </button>
      <button
        type="button"
        className="button button-outline"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await api("/auth/two-factor/cancel", { method: "POST" });
            onCancel();
          } catch (e) {
            setError(errorText(e, locale));
          } finally {
            setBusy(false);
          }
        }}
      >
        {message(locale, "Back to sign in", "Volver a entrar")}
      </button>
    </form>
  );
}
