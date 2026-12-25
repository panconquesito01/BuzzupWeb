"use client";
import { message } from "@/lib/i18n/messages";

import { api, ApiError, type Locale } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { useRef, useState, type FormEvent } from "react";
import Link from "@/components/navigation/localized-link";
import { RegistrationAgreements } from "./legal/registration-agreements";
import { agreementsFromForm } from "@/lib/legal-catalog";
import { PasswordField } from "./auth/password-field";
import { accountCopy } from "./auth/account-copy";
import { ConfirmationResult } from "./auth/confirmation-result";
import { PasskeySignIn } from "./auth/passkey-sign-in";
import { TwoFactorChallenge } from "./auth/two-factor-challenge";
import { ArrowRight } from "lucide-react";
export function AuthForm({
  mode,
  locale,
  onSwitch,
  onDone,
}: {
  mode: "login" | "register";
  locale: Locale;
  onSwitch: () => void;
  onDone: () => Promise<void>;
}) {
  const t = copy(locale);
  const [twoFactor, setTwoFactor] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [requestedAgain, setRequestedAgain] = useState(false);
  const [resend, setResend] = useState(false);
  const [deletionPending, setDeletionPending] = useState(false);
  const keepAccount = useRef(false);
  const [email, setEmail] = useState("");
  const [delivery, setDelivery] = useState("smtp");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setDeletionPending(false);
    const cancelDeletion = keepAccount.current;
    keepAccount.current = false;
    const data = new FormData(e.currentTarget);
    setEmail(String(data.get("email") ?? ""));
    try {
      const response = await api<{ emailDelivery?: string }>(
        `/auth/${mode === "login" ? "login" : "register"}`,
        {
          method: "POST",
          body: JSON.stringify({
            email: data.get("email"),
            password: data.get("password"),
            ...(mode === "register"
              ? {
                  firstName: data.get("firstName"),
                  lastName: data.get("lastName"),
                  username: data.get("username"),
                  birthDate: data.get("birthDate"),
                  acceptTerms: data.get("acceptTerms") === "on",
                  locale,
                  agreements: agreementsFromForm(data),
                }
              : { cancelDeletion }),
          }),
        },
      );
      if (mode === "register") {
        setRequestedAgain(false);
        setDelivery(response.emailDelivery ?? "local");
        setSent(true);
      } else await onDone();
    } catch (e) {
      if (e instanceof ApiError && e.code === "two_factor_required")
        setTwoFactor(true);
      else if (e instanceof ApiError && e.code === "account_deletion_pending")
        setDeletionPending(true);
      else setError(errorText(e, locale));
    } finally {
      setBusy(false);
    }
  }
  async function resendEmail(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await api<{ emailDelivery: string }>(
        "/auth/resend-confirmation",
        { method: "POST", body: JSON.stringify({ email, locale }) },
      );
      setRequestedAgain(true);
      setDelivery(result.emailDelivery);
      setSent(true);
      setResend(false);
    } catch (e) {
      setError(errorText(e, locale));
    } finally {
      setBusy(false);
    }
  }
  if (twoFactor)
    return (
      <TwoFactorChallenge
        locale={locale}
        onDone={onDone}
        onCancel={() => setTwoFactor(false)}
      />
    );
  if (resend)
    return (
      <form className="form-stack" onSubmit={resendEmail}>
        <p className="form-help">{t.resendHelp}</p>
        <label>
          {t.email}
          <input
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            maxLength={254}
            disabled={busy}
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="button button-coral" disabled={busy}>
          {busy ? t.loading : t.resendConfirmation}
        </button>
        <button
          type="button"
          className="button button-outline"
          disabled={busy}
          onClick={() => {
            setResend(false);
            setError("");
          }}
        >
          {t.back}
        </button>
      </form>
    );
  if (sent)
    return (
      <ConfirmationResult
        locale={locale}
        delivery={delivery}
        requestedAgain={requestedAgain}
        onResend={() => {
          setResend(true);
          setError("");
        }}
        onSignin={() => {
          if (mode === "login") setSent(false);
          else onSwitch();
        }}
      />
    );
  return (
    <form className="form-stack" onSubmit={submit}>
      <fieldset className="form-fields" disabled={busy}>
        {mode === "register" && (
          <p className="registration-data-note">
            {message(
              locale,
              "Start with what is needed to create and secure your account. You can add photos and optional details later, with your own privacy settings.",
              "Primero, lo necesario para crear y proteger tu cuenta. Después podrás añadir fotos y datos opcionales con tu propia configuración de privacidad.",
            )}
          </p>
        )}
        {mode === "register" && (
          <>
            <div className="form-row">
              <label>
                {t.firstName}
                <input
                  name="firstName"
                  autoComplete="given-name"
                  required
                  maxLength={60}
                />
              </label>
              <label>
                {t.lastName}
                <input
                  name="lastName"
                  autoComplete="family-name"
                  required
                  maxLength={60}
                />
              </label>
            </div>
            <label>
              {t.username}
              <input
                name="username"
                autoComplete="username"
                required
                minLength={3}
                maxLength={24}
                pattern="[a-zA-Z0-9][a-zA-Z0-9._]{1,22}[a-zA-Z0-9]"
              />
            </label>
          </>
        )}
        <label>
          {t.email}
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
        <PasswordField
          id="auth-password"
          name="password"
          label={t.password}
          locale={locale}
          hint={mode === "register" ? t.passwordHint : undefined}
          autoComplete={
            mode === "register" ? "new-password" : "current-password"
          }
          required
          minLength={mode === "register" ? 15 : 1}
          maxLength={128}
          disabled={busy}
        />
        {mode === "register" && (
          <>
            <label>
              {t.birthDate}
              <input
                name="birthDate"
                type="date"
                required
                autoComplete="bday"
                min="1900-01-01"
                max={new Date(
                  new Date().setUTCFullYear(new Date().getUTCFullYear() - 18),
                )
                  .toISOString()
                  .slice(0, 10)}
              />
            </label>
            <label className="check-label">
              <input name="acceptTerms" type="checkbox" required />
              <span>
                {message(
                  locale,
                  "I declare that I am at least 18 years old.",
                  "Declaro que soy mayor de 18 años.",
                )}{" "}
                <Link href="/normas" target="_blank">
                  {message(locale, "Read the guidelines", "Ver las normas")}
                </Link>
              </span>
            </label>
            <RegistrationAgreements locale={locale} />
          </>
        )}
      </fieldset>
      {mode === "login" && <PasskeySignIn locale={locale} onDone={onDone} />}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {deletionPending && (
        <div className="form-warning" role="alert">
          <p>
            {message(
              locale,
              "This account is scheduled for deletion. You can keep it, with your posts and profile as they were.",
              "Esta cuenta está pendiente de eliminarse. Puedes conservarla, con tus publicaciones y tu perfil como estaban.",
            )}
          </p>
          <button
            type="button"
            className="button button-outline"
            disabled={busy}
            onClick={(event) => {
              keepAccount.current = true;
              event.currentTarget.form?.requestSubmit();
            }}
          >
            {message(
              locale,
              "Keep my account and sign in",
              "Conservar mi cuenta y entrar",
            )}
          </button>
        </div>
      )}
      <button className="button button-coral" disabled={busy}>
        {busy ? t.loading : mode === "login" ? t.signin : t.signup}
        <ArrowRight size={17} />
      </button>
      {mode === "login" && (
        <Link className="account-text-link" href="/recover-password">
          {accountCopy(locale).forgot}
        </Link>
      )}
      <button
        type="button"
        className="resend-link"
        disabled={busy}
        onClick={() => {
          setResend(true);
          setError("");
        }}
      >
        {t.resendConfirmation}
      </button>
      <p className="form-switch">
        {mode === "login" ? t.noAccount : t.hasAccount}{" "}
        <button type="button" onClick={onSwitch} disabled={busy}>
          {mode === "login" ? t.signup : t.signin}
        </button>
      </p>
    </form>
  );
}
