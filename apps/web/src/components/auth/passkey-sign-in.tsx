"use client";
import { message } from "@/lib/i18n/messages";

import { useRef, useState } from "react";
import { Fingerprint } from "lucide-react";
import type { Locale } from "@/lib/api";
import { signInWithPasskey, passkeyError } from "@/lib/passkeys";
import { errorText } from "@/lib/copy";
export function PasskeySignIn({
  locale,
  onDone,
}: {
  locale: Locale;
  onDone: () => Promise<void>;
}) {
  const lock = useRef(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <div className="passkey-signin">
      <button
        type="button"
        className="button button-outline"
        disabled={busy}
        onClick={async () => {
          if (lock.current) return;
          lock.current = true;
          setBusy(true);
          setError("");
          try {
            await signInWithPasskey();
            await onDone();
          } catch (e) {
            setError(passkeyError(e, locale) ?? errorText(e, locale));
          } finally {
            lock.current = false;
            setBusy(false);
          }
        }}
      >
        <Fingerprint size={18} />
        {busy
          ? message(
              locale,
              "Waiting for your device…",
              "Esperando tu dispositivo…",
            )
          : message(locale, "Sign in with a passkey", "Entrar con una passkey")}
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
