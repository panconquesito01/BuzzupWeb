"use client";
import { useRef, useState } from "react";
import {
  ShieldCheck,
  Eye,
  LockKeyhole,
  Cookie,
  ArrowUpRight,
  Check,
} from "lucide-react";
import { useSWRConfig } from "swr";
import Link from "@/components/navigation/localized-link";
import { BlockedAccounts } from "@/components/safety/blocked-accounts";
import { CookieSettingsLink } from "@/components/privacy/cookie-preferences";
import { api, type Account, type Locale } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { message } from "@/lib/i18n/messages";
export function SettingsPrivacy({
  me,
  locale,
}: {
  me: Account;
  locale: Locale;
}) {
  const { mutate } = useSWRConfig();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  async function change(value: boolean) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await api("/me/privacy", {
        method: "PUT",
        body: JSON.stringify({ showRealName: value }),
      });
      await mutate(
        "account",
        { ...me, showRealName: value },
        { revalidate: false },
      );
      await Promise.allSettled([
        mutate("account"),
        mutate((key) => Array.isArray(key) && key[0] === "profile"),
      ]);
      setSaved(true);
    } catch (e) {
      setError(errorText(e, locale));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="settings-panel-body">
      <div className="settings-explanation">
        <ShieldCheck size={22} aria-hidden="true" />
        <p>{copy(locale).privateNote}</p>
      </div>
      <div className="settings-option">
        <div className="settings-option-heading">
          <Eye size={19} aria-hidden="true" />
          <h3>{message(locale, "Public name", "Nombre público")}</h3>
        </div>
        <label className="settings-toggle-row">
          <span>
            <strong>{copy(locale).showName}</strong>
            <small>
              {message(
                locale,
                "When disabled, people see your username instead of your real name.",
                "Si lo desactivas, las personas verán tu nombre de usuario en lugar de tu nombre real.",
              )}
            </small>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={me.showRealName}
            disabled={busy}
            onChange={(e) => void change(e.target.checked)}
          />
          <span className="settings-switch" aria-hidden="true" />
        </label>
        <p className="settings-save-hint">
          {message(
            locale,
            "This change is saved automatically.",
            "Este cambio se guarda automáticamente.",
          )}
        </p>
        {busy && (
          <p className="settings-feedback" role="status">
            {message(locale, "Saving…", "Guardando…")}
          </p>
        )}
        {saved && (
          <p className="settings-feedback" role="status">
            <Check size={16} aria-hidden="true" />
            {copy(locale).updated}
          </p>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="settings-option">
        <div className="settings-option-heading">
          <LockKeyhole size={19} aria-hidden="true" />
          <h3>{message(locale, "Personal data", "Datos personales")}</h3>
        </div>
        <p>
          {message(
            locale,
            "Email and birth date always stay private. Your chosen profile photo and cover are public.",
            "El correo y la fecha de nacimiento siempre son privados. La foto de perfil y la portada que elijas son públicas.",
          )}
        </p>
        <Link className="settings-text-link" href="/settings?section=profile">
          {message(locale, "Edit your profile", "Editar tu perfil")}
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <div className="settings-option">
        <div className="settings-option-heading">
          <Cookie size={19} aria-hidden="true" />
          <h3>
            {message(locale, "Cookie preferences", "Preferencias de cookies")}
          </h3>
        </div>
        <CookieSettingsLink locale={locale} />
      </div>
      <BlockedAccounts accountId={me.id} locale={locale} />
      <Link className="settings-text-link" href="/legal/privacidad">
        {message(locale, "Read privacy policy", "Leer política de privacidad")}
        <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}
