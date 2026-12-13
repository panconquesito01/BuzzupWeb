"use client";
import { message } from "@/lib/i18n/messages";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import useSWR from "swr";
import {
  ShieldCheck,
  Fingerprint,
  KeyRound,
  Trash2,
  Download,
  Check,
} from "lucide-react";
import { api, type Locale } from "@/lib/api";
import { addPasskey, passkeyError, type SecurityProof } from "@/lib/passkeys";
import { errorText } from "@/lib/copy";
import { PasswordField } from "@/components/auth/password-field";
type Snapshot = {
  twoFactorEnabled: boolean;
  recoveryCodesLeft: number;
  passkeys: { id: string; name: string; createdAt: string }[];
  createdAt: string | null;
  lastLoginAt: string | null;
  emailVerified: boolean;
};
export function SecurityPanel({
  locale,
  accountId,
}: {
  locale: Locale;
  accountId: string;
}) {
  const {
    data,
    error: loadError,
    mutate,
  } = useSWR(["security", accountId], () => api<Snapshot>("/me/security"), {
    shouldRetryOnError: false,
  });
  const [password, setPassword] = useState(""),
    [code, setCode] = useState(""),
    [name, setName] = useState(message(locale, "My device", "Mi dispositivo")),
    [setup, setSetup] = useState<{ key: string; uri: string } | null>(null),
    [qr, setQr] = useState(""),
    [codes, setCodes] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    lock = useRef(false);
  useEffect(() => {
    if (!setup) return;
    let cancelled = false;
    void import("qrcode")
      .then((q) =>
        q.toDataURL(setup.uri, {
          width: 200,
          margin: 2,
          errorCorrectionLevel: "M",
        }),
      )
      .then((value) => {
        if (!cancelled) setQr(value);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [setup]);
  async function action(task: (proof: SecurityProof) => Promise<void>) {
    if (lock.current) return;
    if (!password) {
      setError(
        message(
          locale,
          "Enter your current password to continue.",
          "Escribe tu contraseña actual para continuar.",
        ),
      );
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await task({ password, code });
      await mutate();
    } catch (e) {
      setError(passkeyError(e, locale) ?? errorText(e, locale));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function done() {
    setPassword("");
    setCode("");
    setSetup(null);
    setQr("");
    setNotice(
      message(locale, "Security settings updated.", "Seguridad actualizada."),
    );
  }
  if (loadError)
    return (
      <div className="form-stack">
        <p className="form-error">{errorText(loadError, locale)}</p>
        <button className="button button-outline" onClick={() => void mutate()}>
          {message(locale, "Retry", "Reintentar")}
        </button>
      </div>
    );
  if (!data)
    return (
      <p role="status">
        {message(
          locale,
          "Loading your security settings…",
          "Cargando tu configuración de seguridad…",
        )}
      </p>
    );
  return (
    <section className="security-panel" aria-busy={busy}>
      <div className="security-overview">
        <ShieldCheck size={24} />
        <div>
          <h3>
            {message(locale, "Protect your account", "Protege tu cuenta")}
          </h3>
          <p>
            {data.emailVerified
              ? message(locale, "Email confirmed", "Correo confirmado")
              : message(locale, "Confirm your email", "Confirma tu correo")}
            {data.lastLoginAt
              ? ` · ${message(locale, "Last connection", "Última conexión")}: ${new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(data.lastLoginAt))}`
              : ""}
          </p>
        </div>
      </div>
      <div className="security-proof form-stack">
        <p>
          {message(
            locale,
            "Sensitive changes require your current password. If 2FA is enabled, also enter an authenticator or unused recovery code.",
            "Los cambios sensibles requieren tu contraseña actual. Si tienes 2FA, añade un código del autenticador o de recuperación sin usar.",
          )}
        </p>
        <PasswordField
          id="security-password"
          label={message(locale, "Current password", "Contraseña actual")}
          locale={locale}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          disabled={busy}
          maxLength={128}
        />
        <label>
          {message(locale, "Security code", "Código de seguridad")}
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="one-time-code"
            maxLength={30}
            disabled={busy}
            placeholder="123456"
          />
        </label>
      </div>
      <div className="security-section">
        <div className="security-section-heading">
          <ShieldCheck size={20} />
          <div>
            <h3>
              {message(locale, "Authenticator app", "Aplicación autenticadora")}
            </h3>
            <p>
              {data.twoFactorEnabled
                ? message(
                    locale,
                    "Two-factor authentication is on.",
                    "La autenticación de dos factores está activa.",
                  )
                : message(
                    locale,
                    "Add a code after your password when signing in.",
                    "Añade un código después de tu contraseña al entrar.",
                  )}
            </p>
          </div>
          <span
            className={`security-status ${data.twoFactorEnabled ? "enabled" : ""}`}
          >
            {data.twoFactorEnabled
              ? message(locale, "On", "Activa")
              : message(locale, "Off", "Inactiva")}
          </span>
        </div>
        {!data.twoFactorEnabled && !setup && (
          <button
            type="button"
            className="button button-outline"
            disabled={busy}
            onClick={() =>
              void action(async (proof) => {
                setSetup(
                  await api("/me/security/authenticator/setup", {
                    method: "POST",
                    body: JSON.stringify(proof),
                  }),
                );
              })
            }
          >
            {message(locale, "Set up authenticator", "Configurar autenticador")}
          </button>
        )}
        {setup && (
          <div className="authenticator-setup">
            {qr && (
              <Image
                src={qr}
                alt={message(
                  locale,
                  "Scan in your authenticator app",
                  "Escanea en tu aplicación autenticadora",
                )}
                width={200}
                height={200}
                unoptimized
              />
            )}
            <div>
              <h4>
                {message(
                  locale,
                  "Scan or enter this key",
                  "Escanea o introduce esta clave",
                )}
              </h4>
              <p>
                {message(
                  locale,
                  "Add a time-based account in your authenticator. Never share this key.",
                  "Añade una cuenta basada en tiempo en tu autenticador. No compartas esta clave.",
                )}
              </p>
              <code className="authenticator-key">
                {setup.key.match(/.{1,4}/g)?.join(" ")}
              </code>
              <p>
                {message(
                  locale,
                  "Enter its current code above, then activate 2FA.",
                  "Escribe su código actual en el campo de arriba y activa 2FA.",
                )}
              </p>
              <button
                type="button"
                className="button button-ink"
                disabled={busy}
                onClick={() =>
                  void action(async (proof) => {
                    const result = await api<{ codes: string[] }>(
                      "/me/security/authenticator/enable",
                      { method: "POST", body: JSON.stringify(proof) },
                    );
                    setCodes(result.codes);
                    done();
                  })
                }
              >
                {message(locale, "Enable 2FA", "Activar 2FA")}
              </button>
            </div>
          </div>
        )}
        {data.twoFactorEnabled && (
          <div className="security-actions">
            <button
              type="button"
              className="button button-outline"
              disabled={busy}
              onClick={() =>
                void action(async (proof) => {
                  const result = await api<{ codes: string[] }>(
                    "/me/security/recovery-codes",
                    { method: "POST", body: JSON.stringify(proof) },
                  );
                  setCodes(result.codes);
                  done();
                })
              }
            >
              <KeyRound size={16} />
              {message(
                locale,
                "Generate new recovery codes",
                "Generar códigos nuevos",
              )}
            </button>
            <button
              type="button"
              className="security-danger"
              disabled={busy}
              onClick={() =>
                void action(async (proof) => {
                  await api("/me/security/authenticator/disable", {
                    method: "POST",
                    body: JSON.stringify(proof),
                  });
                  setCodes([]);
                  done();
                })
              }
            >
              {message(locale, "Disable 2FA", "Desactivar 2FA")}
            </button>
            <small>
              {data.recoveryCodesLeft}{" "}
              {message(
                locale,
                "recovery codes remaining",
                "códigos de recuperación disponibles",
              )}
            </small>
          </div>
        )}
      </div>
      {codes.length > 0 && (
        <section
          className="recovery-codes"
          aria-label={message(
            locale,
            "Save your recovery codes",
            "Guarda tus códigos de recuperación",
          )}
        >
          <h3>
            {message(
              locale,
              "Keep these codes somewhere safe",
              "Guarda estos códigos en un lugar seguro",
            )}
          </h3>
          <p>
            {message(
              locale,
              "Shown only now. Each works once. New codes replace all previous codes. They are not saved in this browser.",
              "Solo se muestran ahora. Cada uno funciona una vez. Los nuevos sustituyen a los anteriores. No se guardan en este navegador.",
            )}
          </p>
          <ol>
            {codes.map((value) => (
              <li key={value}>
                <code>{value}</code>
              </li>
            ))}
          </ol>
          <div className="security-actions">
            <a
              className="button button-outline"
              href={`data:text/plain;charset=utf-8,${encodeURIComponent("BuzzUp — " + message(locale, "recovery codes", "códigos de recuperación") + "\n\n" + codes.join("\n"))}`}
              download="buzzup-recovery-codes.txt"
            >
              <Download size={16} />
              {message(locale, "Download codes", "Descargar códigos")}
            </a>
            <button
              type="button"
              className="button button-ink"
              onClick={() => setCodes([])}
            >
              <Check size={16} />
              {message(locale, "I saved them", "Ya los guardé")}
            </button>
          </div>
        </section>
      )}
      <div className="security-section">
        <div className="security-section-heading">
          <Fingerprint size={22} />
          <div>
            <h3>{message(locale, "Passkeys", "Passkeys")}</h3>
            <p>
              {message(
                locale,
                "Sign in with your device PIN, security key or local verification. BuzzUp receives no biometric data.",
                "Entra con el PIN de tu dispositivo, una llave de seguridad o su verificación local. BuzzUp no recibe datos biométricos.",
              )}
            </p>
          </div>
        </div>
        <label>
          {message(locale, "Passkey name", "Nombre de la passkey")}
          <input
            value={name}
            maxLength={60}
            disabled={busy}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="button button-outline"
          disabled={busy}
          onClick={() =>
            void action(async (proof) => {
              await addPasskey(proof, name);
              done();
            })
          }
        >
          <Fingerprint size={18} />
          {message(locale, "Create passkey", "Crear passkey")}
        </button>
        {data.passkeys.length === 0 ? (
          <p className="form-help">
            {message(
              locale,
              "No passkeys yet. Your password remains available.",
              "Todavía no tienes passkeys. Tu contraseña sigue disponible.",
            )}
          </p>
        ) : (
          <ul className="passkey-list">
            {data.passkeys.map((key) => (
              <li key={key.id}>
                <KeyRound size={18} />
                <div>
                  <strong>{key.name}</strong>
                  <small>
                    {new Intl.DateTimeFormat(locale, {
                      dateStyle: "medium",
                    }).format(new Date(key.createdAt))}
                  </small>
                </div>
                <button
                  type="button"
                  className="icon-button"
                  disabled={busy}
                  aria-label={
                    message(locale, "Remove ", "Eliminar ") + key.name
                  }
                  onClick={() =>
                    void action(async (proof) => {
                      await api(
                        `/me/security/passkeys/${encodeURIComponent(key.id)}/remove`,
                        { method: "POST", body: JSON.stringify(proof) },
                      );
                      done();
                    })
                  }
                >
                  <Trash2 size={17} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="security-notice" role="status">
          {notice}
        </p>
      )}
    </section>
  );
}
