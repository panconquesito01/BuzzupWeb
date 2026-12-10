"use client";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { api, currentAccount, type Locale } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { savePreference } from "@/lib/cookie-preferences";
import { Avatar, Brand } from "@/components/ui";
import { SettingsForm } from "@/components/profile-settings";
import { CookieSettingsLink } from "@/components/privacy/cookie-preferences";
import { AgreementReview } from "@/components/legal/agreement-review";
type Receipt = {
  version: string;
  contentHash: string;
  locale: string;
  acceptedAt: string;
};
export function SettingsPage({
  density,
}: {
  locale: Locale;
  theme: "light" | "dark";
  density: "compact" | "comfortable";
}) {
  const {
    locale,
    setLocale,
    theme: globalTheme,
    setTheme: changeGlobalTheme,
  } = useSitePreferences();
  const t = copy(locale),
    en = locale === "en";
  const [tab, setTab] = useState("profile"),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [selectedTheme, setTheme] = useState(globalTheme),
    [selectedDensity, setDensity] = useState(density);
  const router = useRouter();
  const {
    data: me,
    error,
    isLoading,
    mutate,
  } = useSWR("account", currentAccount, { shouldRetryOnError: false });
  const { data: receipts, mutate: refreshReceipts } = useSWR(
    me ? ["agreements", me.id] : null,
    () => api<Receipt[]>("/me/agreements"),
    { shouldRetryOnError: false },
  );
  async function logout() {
    await api("/auth/logout", { method: "POST" });
    await mutate(null, { revalidate: false });
    router.replace("/");
  }
  async function privacy(value: boolean) {
    if (busy || !me) return;
    setBusy(true);
    setNotice("");
    try {
      await api("/me/privacy", {
        method: "PUT",
        body: JSON.stringify({ showRealName: value }),
      });
      await mutate({ ...me, showRealName: value }, { revalidate: false });
      setNotice(t.updated);
    } catch (e) {
      setNotice(errorText(e, locale));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="settings-page">
      <header className="social-page-top">
        <Brand />
        <Link href={me ? `/u/${me.username}` : "/"}>
          {en ? "Back" : "Volver"}
        </Link>
      </header>
      <main id="main">
        <h1>{en ? "Your account, your way." : "Tu cuenta, a tu manera."}</h1>
        {isLoading && <p role="status">{t.loading}…</p>}
        {error && (
          <div className="form-stack">
            <p className="form-error">{errorText(error, locale)}</p>
            <button
              className="button button-outline"
              onClick={() => void mutate().catch(() => {})}
            >
              {t.retry}
            </button>
          </div>
        )}
        {!isLoading && !error && !me && (
          <div className="empty-state">
            <p>
              {en
                ? "Sign in to manage your settings."
                : "Entra para gestionar tu configuración."}
            </p>
            <Link className="button button-ink" href="/sign-in">
              {t.signin}
            </Link>
          </div>
        )}
        {me && (
          <div className="settings-layout">
            <nav
              aria-label={
                en ? "Settings sections" : "Secciones de configuración"
              }
            >
              {[
                ["profile", en ? "Profile" : "Perfil"],
                ["privacy", en ? "Privacy" : "Privacidad"],
                ["appearance", en ? "Appearance" : "Apariencia"],
                ["account", en ? "Account" : "Cuenta"],
                ["agreements", en ? "Agreements" : "Acuerdos"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  aria-pressed={tab === id}
                  onClick={() => {
                    setTab(id);
                    setNotice("");
                  }}
                >
                  {label}
                </button>
              ))}
            </nav>
            <section className="settings-content">
              {tab === "profile" && (
                <>
                  <h2>{en ? "Edit your profile" : "Editar tu perfil"}</h2>
                  <SettingsForm
                    me={me}
                    locale={locale}
                    onDone={async () => {
                      await mutate();
                      setNotice(t.updated);
                    }}
                    onLogout={logout}
                  />
                </>
              )}
              {tab === "privacy" && (
                <>
                  <h2>
                    {en ? "Choose what is public" : "Decide qué es público"}
                  </h2>
                  <label className="setting-choice">
                    <input
                      type="checkbox"
                      checked={me.showRealName}
                      disabled={busy}
                      onChange={(e) => void privacy(e.target.checked)}
                    />
                    <span>{t.showName}</span>
                  </label>
                  <p>{t.privateNote}</p>
                  <p>
                    {en
                      ? "Email and birth date always stay private. Your chosen profile photo and cover are public."
                      : "El correo y la fecha de nacimiento siempre son privados. La foto de perfil y la portada que elijas son públicas."}
                  </p>
                  <CookieSettingsLink locale={locale} />
                  <Link href="/legal/privacidad">
                    {en ? "Read privacy policy" : "Leer política de privacidad"}
                  </Link>
                </>
              )}
              {tab === "appearance" && (
                <>
                  <h2>{en ? "Make it comfortable" : "Ponlo a tu gusto"}</h2>
                  <p>
                    {en
                      ? "Preferences are saved only if you allow optional functional storage."
                      : "Las preferencias solo se guardan si permites almacenamiento funcional opcional."}
                  </p>
                  <div className="form-stack">
                    <label>
                      {en ? "Theme" : "Tema"}
                      <select
                        value={selectedTheme}
                        onChange={(e) => {
                          const value = e.target.value as "light" | "dark";
                          setTheme(value);
                          changeGlobalTheme(value);
                          document.documentElement.dataset.theme = value;
                          savePreference("buzzup-theme", value);
                        }}
                      >
                        <option value="light">{en ? "Light" : "Claro"}</option>
                        <option value="dark">{en ? "Dark" : "Oscuro"}</option>
                      </select>
                    </label>
                    <label>
                      {en ? "Language" : "Idioma"}
                      <select
                        value={locale}
                        onChange={(e) => {
                          const value = e.target.value as Locale;
                          setLocale(value);
                          document.documentElement.lang = value;
                          savePreference("buzzup-locale", value);
                        }}
                      >
                        <option value="es">Español</option>
                        <option value="en">English</option>
                      </select>
                    </label>
                    <label>
                      {t.feedView}
                      <select
                        value={selectedDensity}
                        onChange={(e) => {
                          const value = e.target.value as
                            "compact" | "comfortable";
                          setDensity(value);
                          savePreference("buzzup-density", value);
                        }}
                      >
                        <option value="comfortable">{t.comfortable}</option>
                        <option value="compact">{t.compact}</option>
                      </select>
                    </label>
                  </div>
                  <CookieSettingsLink locale={locale} />
                </>
              )}
              {tab === "account" && (
                <>
                  <h2>{en ? "Security and access" : "Seguridad y acceso"}</h2>
                  <div className="settings-identity">
                    <Avatar name={me.username} src={me.avatarUrl} />
                    <div>
                      <strong>@{me.username}</strong>
                      <p>{me.email}</p>
                    </div>
                  </div>
                  <Link
                    className="button button-outline"
                    href="/recover-password"
                  >
                    {en ? "Change my password" : "Cambiar mi contraseña"}
                  </Link>
                  <p>
                    {en
                      ? "Use a recovery link to choose a new password. Previous sessions are revoked after the change."
                      : "Usa un enlace de recuperación para elegir una nueva contraseña. El cambio invalida las sesiones anteriores."}
                  </p>
                  <a href="mailto:davidrivera0712@gmail.com?subject=Solicitud%20de%20eliminaci%C3%B3n%20de%20cuenta%20BuzzUp">
                    {en
                      ? "Request account deletion"
                      : "Solicitar eliminación de cuenta"}
                  </a>
                  <p>
                    {en
                      ? "Deletion requests are reviewed by the operator; this link does not erase your account automatically."
                      : "El responsable revisa las solicitudes; este enlace no elimina automáticamente tu cuenta."}
                  </p>
                  <button
                    className="button button-outline"
                    onClick={() =>
                      void logout().catch((e) =>
                        setNotice(errorText(e, locale)),
                      )
                    }
                  >
                    {t.signout}
                  </button>
                </>
              )}
              {tab === "agreements" && (
                <>
                  <h2>{en ? "Your agreements" : "Tus acuerdos"}</h2>
                  <Link href="/legal">
                    {en ? "Open legal center" : "Abrir centro legal"}
                  </Link>
                  {me.needsAgreements && (
                    <AgreementReview
                      locale={locale}
                      onDone={async () => {
                        await Promise.allSettled([mutate(), refreshReceipts()]);
                        setNotice(t.updated);
                      }}
                    />
                  )}
                  {receipts?.map((r, i) => (
                    <div className="agreement-receipt" key={r.contentHash + i}>
                      <strong>{r.version}</strong>
                      <time>
                        {new Intl.DateTimeFormat(locale, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(r.acceptedAt))}
                      </time>
                      <small>
                        {en ? "Language" : "Idioma"}: {r.locale} · SHA-256:{" "}
                        {r.contentHash.slice(0, 16)}…
                      </small>
                    </div>
                  ))}
                </>
              )}
              {notice && (
                <p className="settings-notice" role="status">
                  {notice}
                </p>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
