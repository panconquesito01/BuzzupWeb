"use client";
import { useRef, useState } from "react";
import { LogOut, KeyRound, Trash2, Check } from "lucide-react";
import Link from "@/components/navigation/localized-link";
import { Avatar } from "@/components/ui";
import { SecurityPanel } from "@/components/security/security-panel";
import type { Account, Locale } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { message } from "@/lib/i18n/messages";
export function SettingsAccount({
  me,
  locale,
  onLogout,
}: {
  me: Account;
  locale: Locale;
  onLogout: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const lock = useRef(false);
  async function logout() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await onLogout();
    } catch (e) {
      setError(errorText(e, locale));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="settings-panel-body">
      <div className="settings-account-card">
        <Avatar name={me.username} src={me.avatarUrl} />
        <div>
          <strong>@{me.username}</strong>
          <span>{me.email}</span>
          {me.emailVerified && (
            <small>
              <Check size={14} aria-hidden="true" />
              {message(locale, "Email confirmed", "Correo confirmado")}
            </small>
          )}
        </div>
      </div>
      <SecurityPanel locale={locale} accountId={me.id} />
      <div className="settings-option">
        <div className="settings-option-heading">
          <KeyRound size={19} aria-hidden="true" />
          <h3>
            {message(locale, "Change my password", "Cambiar mi contraseña")}
          </h3>
        </div>
        <p>
          {message(
            locale,
            "Use a recovery link to choose a new password. Previous sessions are revoked after the change.",
            "Usa un enlace de recuperación para elegir una nueva contraseña. El cambio invalida las sesiones anteriores.",
          )}
        </p>
        <Link className="button button-outline" href="/recover-password">
          {message(locale, "Change my password", "Cambiar mi contraseña")}
        </Link>
      </div>
      <div className="settings-option settings-account-exit">
        <div>
          <h3>{copy(locale).signout}</h3>
          <p>@{me.username}</p>
        </div>
        <button
          className="button button-outline"
          disabled={busy}
          onClick={() => void logout()}
        >
          <LogOut size={16} aria-hidden="true" />
          {copy(locale).signout}
        </button>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="settings-danger-zone">
        <h3>
          <Trash2 size={18} aria-hidden="true" />
          {message(
            locale,
            "Request account deletion",
            "Solicitar eliminación de cuenta",
          )}
        </h3>
        <p>
          {message(
            locale,
            "Deletion requests are reviewed by the operator; this link does not erase your account automatically.",
            "El responsable revisa las solicitudes; este enlace no elimina automáticamente tu cuenta.",
          )}
        </p>
        <a
          className="settings-text-link"
          href="mailto:davidrivera0712@gmail.com?subject=BuzzUp%20-%20Account%20deletion"
        >
          {message(
            locale,
            "Request account deletion",
            "Solicitar eliminación de cuenta",
          )}
        </a>
      </div>
    </div>
  );
}
