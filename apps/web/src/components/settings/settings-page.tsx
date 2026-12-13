"use client";
import { SelectField } from "@/components/controls/select-field";
import { locales } from "@/lib/i18n/locales";
import { message } from "@/lib/i18n/messages";

import { useSitePreferences } from "@/components/navigation/site-preferences";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { requiredDocuments } from "@/lib/legal-catalog";
import Link from "@/components/navigation/localized-link";
import { useRouter } from "@/components/navigation/use-localized-router";
import useSWR from "swr";
import { api, currentAccount, type Locale } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { savePreference } from "@/lib/cookie-preferences";
import { Avatar, Brand } from "@/components/ui";
import { SecurityPanel } from "@/components/security/security-panel";
import { SettingsForm } from "@/components/profile-settings";
import { CookieSettingsLink } from "@/components/privacy/cookie-preferences";
import { AgreementReview } from "@/components/legal/agreement-review";
type Receipt = {
  version: string;
  contentHash: string;
  locale: string;
  acceptedAt: string;
  terms: boolean;
  privacyRead: boolean;
  dataAuthorization: boolean;
  community: boolean;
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
  const t = copy(locale);
  const section = useSearchParams().get("section");
  const [tab, setTab] = useState(
      section &&
        ["profile", "privacy", "appearance", "account", "agreements"].includes(
          section,
        )
        ? section
        : "profile",
    ),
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
          {message(locale, "Back", "Volver")}
        </Link>
      </header>
      <main id="main">
        <h1>
          {message(
            locale,
            "Your account, your way.",
            "Tu cuenta, a tu manera.",
          )}
        </h1>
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
              {message(
                locale,
                "Sign in to manage your settings.",
                "Entra para gestionar tu configuración.",
              )}
            </p>
            <Link className="button button-ink" href="/sign-in">
              {t.signin}
            </Link>
          </div>
        )}
        {me && (
          <div className="settings-layout">
            <nav
              aria-label={message(
                locale,
                "Settings sections",
                "Secciones de configuración",
              )}
            >
              {[
                ["profile", message(locale, "Profile", "Perfil")],
                ["privacy", message(locale, "Privacy", "Privacidad")],
                ["appearance", message(locale, "Appearance", "Apariencia")],
                ["account", message(locale, "Account", "Cuenta")],
                ["agreements", message(locale, "Agreements", "Acuerdos")],
              ].map(([id, label]) => (
                <button
                  key={id}
                  aria-pressed={tab === id}
                  onClick={() => {
                    setTab(id);
                    const url = new URL(location.href);
                    url.searchParams.set("section", id);
                    window.history.replaceState(
                      window.history.state,
                      "",
                      url.pathname + url.search + url.hash,
                    );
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
                  <h2>
                    {message(locale, "Edit your profile", "Editar tu perfil")}
                  </h2>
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
                    {message(
                      locale,
                      "Choose what is public",
                      "Decide qué es público",
                    )}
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
                    {message(
                      locale,
                      "Email and birth date always stay private. Your chosen profile photo and cover are public.",
                      "El correo y la fecha de nacimiento siempre son privados. La foto de perfil y la portada que elijas son públicas.",
                    )}
                  </p>
                  <CookieSettingsLink locale={locale} />
                  <Link href="/legal/privacidad">
                    {message(
                      locale,
                      "Read privacy policy",
                      "Leer política de privacidad",
                    )}
                  </Link>
                </>
              )}
              {tab === "appearance" && (
                <>
                  <h2>
                    {message(locale, "Make it comfortable", "Ponlo a tu gusto")}
                  </h2>
                  <p>
                    {message(
                      locale,
                      "Preferences are saved only if you allow optional functional storage.",
                      "Las preferencias solo se guardan si permites almacenamiento funcional opcional.",
                    )}
                  </p>
                  <div className="form-stack">
                    <label>
                      {message(locale, "Theme", "Tema")}
                      <SelectField
                        aria-label={message(locale, "Theme", "Tema")}
                        value={selectedTheme}
                        onValueChange={(selected) => {
                          const value = selected as "light" | "dark";
                          setTheme(value);
                          changeGlobalTheme(value);
                          document.documentElement.dataset.theme = value;
                          savePreference("buzzup-theme", value);
                        }}
                      >
                        <option value="light">
                          {message(locale, "Light", "Claro")}
                        </option>
                        <option value="dark">
                          {message(locale, "Dark", "Oscuro")}
                        </option>
                      </SelectField>
                    </label>
                    <label>
                      {message(locale, "Language", "Idioma")}
                      <SelectField
                        aria-label={message(locale, "Language", "Idioma")}
                        value={locale}
                        onValueChange={(selected) => {
                          const value = selected as Locale;
                          setLocale(value);
                          document.documentElement.lang = value;
                          savePreference("buzzup-locale", value);
                        }}
                      >
                        {locales.map((l) => (
                          <option key={l.code} value={l.code} lang={l.code}>
                            {l.name}
                          </option>
                        ))}
                      </SelectField>
                    </label>
                    <label>
                      {t.feedView}
                      <SelectField
                        aria-label={t.feedView}
                        value={selectedDensity}
                        onValueChange={(selected) => {
                          const value = selected as "compact" | "comfortable";
                          setDensity(value);
                          savePreference("buzzup-density", value);
                        }}
                      >
                        <option value="comfortable">{t.comfortable}</option>
                        <option value="compact">{t.compact}</option>
                      </SelectField>
                    </label>
                  </div>
                  <CookieSettingsLink locale={locale} />
                </>
              )}
              {tab === "account" && (
                <>
                  <h2>
                    {message(
                      locale,
                      "Security and access",
                      "Seguridad y acceso",
                    )}
                  </h2>
                  <SecurityPanel locale={locale} accountId={me.id} />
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
                    {message(
                      locale,
                      "Change my password",
                      "Cambiar mi contraseña",
                    )}
                  </Link>
                  <p>
                    {message(
                      locale,
                      "Use a recovery link to choose a new password. Previous sessions are revoked after the change.",
                      "Usa un enlace de recuperación para elegir una nueva contraseña. El cambio invalida las sesiones anteriores.",
                    )}
                  </p>
                  <a href="mailto:davidrivera0712@gmail.com?subject=Solicitud%20de%20eliminaci%C3%B3n%20de%20cuenta%20BuzzUp">
                    {message(
                      locale,
                      "Request account deletion",
                      "Solicitar eliminación de cuenta",
                    )}
                  </a>
                  <p>
                    {message(
                      locale,
                      "Deletion requests are reviewed by the operator; this link does not erase your account automatically.",
                      "El responsable revisa las solicitudes; este enlace no elimina automáticamente tu cuenta.",
                    )}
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
                  <h2>{message(locale, "Your agreements", "Tus acuerdos")}</h2>
                  <Link href="/legal">
                    {message(locale, "Open legal center", "Abrir centro legal")}
                  </Link>
                  {!me.needsAgreements && (
                    <p className="agreement-saved-status" role="status">
                      <Check size={18} />
                      {message(
                        locale,
                        "Legal agreements saved",
                        "Acuerdos legales guardados",
                      )}
                    </p>
                  )}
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
                      <ul className="saved-agreement-list">
                        {requiredDocuments.map(
                          (d, j) =>
                            [
                              r.terms,
                              r.privacyRead,
                              r.dataAuthorization,
                              r.community,
                            ][j] && (
                              <li key={d.field}>
                                <Check size={15} aria-hidden="true" />
                                <span>{message(locale, d.en, d.es)}</span>
                              </li>
                            ),
                        )}
                      </ul>
                      <time>
                        {new Intl.DateTimeFormat(locale, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(r.acceptedAt))}
                      </time>
                      <small>
                        {message(locale, "Language", "Idioma")}: {r.locale} ·
                        SHA-256: {r.contentHash.slice(0, 16)}…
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
