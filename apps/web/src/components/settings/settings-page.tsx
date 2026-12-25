"use client";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import { ArrowUpRight } from "lucide-react";
import { currentAccount, type Locale } from "@/lib/api";
import { message } from "@/lib/i18n/messages";
import { copy, errorText } from "@/lib/copy";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { useRouter } from "@/components/navigation/use-localized-router";
import { useSignOut } from "@/components/privacy/sign-out";
import Link from "@/components/navigation/localized-link";
import { Brand } from "@/components/ui";
import { SettingsProfile } from "./settings-profile";
import { SettingsNavigation, settingsSections } from "./settings-navigation";
import { SettingsPrivacy } from "./settings-privacy";
import { SettingsAppearance } from "./settings-appearance";
import { SettingsAccount } from "./settings-account";
import { SettingsNotifications } from "./settings-notifications";
import { SettingsAgreements } from "./settings-agreements";
export function SettingsPage({
  density,
}: {
  locale: Locale;
  theme: "light" | "dark";
  density: "compact" | "comfortable";
}) {
  const { locale } = useSitePreferences();
  const router = useRouter();
  const signOut = useSignOut();
  const section = useSearchParams().get("section");
  const current =
    settingsSections(locale).find((s) => s.id === section) ??
    settingsSections(locale)[0];
  const t = copy(locale);
  const {
    data: me,
    error,
    isLoading,
    mutate,
  } = useSWR("account", currentAccount, { shouldRetryOnError: false });
  async function logout() {
    if (!me || !(await signOut(me.id))) return;
    await mutate(null, { revalidate: false });
    router.replace("/");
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
        <div className="settings-page-heading">
          <div>
            <h1>{message(locale, "Settings", "Configuración")}</h1>
            <p>
              {message(
                locale,
                "Manage your profile, privacy and account preferences.",
                "Administra tu perfil, tu privacidad y las preferencias de tu cuenta.",
              )}
            </p>
          </div>
          <Link href="/ayuda" className="settings-text-link">
            {message(locale, "Help", "Ayuda")}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        {isLoading && <p role="status">{t.loading}…</p>}
        {error && (
          <div className="settings-load-error">
            <p className="form-error" role="alert">
              {errorText(error, locale)}
            </p>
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
            <SettingsNavigation locale={locale} active={current.id} me={me} />
            <section
              className="settings-content"
              aria-labelledby="settings-section-title"
            >
              <header className="settings-section-header">
                <span className="settings-section-icon">
                  <current.Icon size={24} aria-hidden="true" />
                </span>
                <div>
                  <h2 id="settings-section-title">{current.title}</h2>
                  <p>{current.description}</p>
                </div>
              </header>
              {current.id === "profile" && (
                <SettingsProfile
                  key={me.id}
                  me={me}
                  locale={locale}
                  onChanged={mutate}
                  onLogout={logout}
                />
              )}
              {current.id === "privacy" && (
                <SettingsPrivacy key={me.id} me={me} locale={locale} />
              )}
              {current.id === "appearance" && (
                <SettingsAppearance density={density} />
              )}
              {current.id === "account" && (
                <SettingsAccount
                  key={me.id}
                  me={me}
                  locale={locale}
                  onLogout={logout}
                />
              )}
              {current.id === "notifications" && (
                <SettingsNotifications key={me.id} me={me} locale={locale} />
              )}
              {current.id === "agreements" && (
                <SettingsAgreements
                  key={me.id}
                  me={me}
                  locale={locale}
                  onChanged={mutate}
                />
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
