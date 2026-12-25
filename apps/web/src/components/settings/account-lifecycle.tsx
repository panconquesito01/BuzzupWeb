"use client";
import { useState } from "react";
import { MonitorX, Trash2 } from "lucide-react";
import { useSWRConfig } from "swr";
import { api, type Locale } from "@/lib/api";
import { message } from "@/lib/i18n/messages";
import { ConfirmActionDialog } from "@/components/controls/confirm-action-dialog";
import { PasswordField } from "@/components/auth/password-field";
import { useRouter } from "@/components/navigation/use-localized-router";
/** Closing other sessions and deleting the account. */
export function AccountLifecycle({ locale }: { locale: Locale }) {
  const { mutate } = useSWRConfig(),
    router = useRouter();
  const [open, setOpen] = useState<"sessions" | "deletion" | null>(null),
    [closed, setClosed] = useState(false),
    [password, setPassword] = useState(""),
    [code, setCode] = useState("");
  function dismiss() {
    setOpen(null);
    setPassword("");
    setCode("");
  }
  return (
    <>
      <div className="settings-option">
        <div className="settings-option-heading">
          <MonitorX size={19} aria-hidden="true" />
          <h3>{message(locale, "Other sessions", "Otras sesiones")}</h3>
        </div>
        <p>
          {message(
            locale,
            "Sign out everywhere except here if you used a shared device or lost one. Every session also ends after 30 days.",
            "Cierra la sesión en todas partes menos aquí si usaste un equipo compartido o perdiste alguno. Además, toda sesión termina a los 30 días.",
          )}
        </p>
        <button
          className="button button-outline"
          onClick={() => {
            setClosed(false);
            setOpen("sessions");
          }}
        >
          {message(locale, "Close other sessions", "Cerrar otras sesiones")}
        </button>
        {closed && (
          <p className="settings-feedback" role="status">
            {message(
              locale,
              "The other sessions were closed.",
              "Se cerraron las demás sesiones.",
            )}
          </p>
        )}
      </div>
      <div className="settings-danger-zone">
        <h3>
          <Trash2 size={18} aria-hidden="true" />
          {message(locale, "Delete my account", "Eliminar mi cuenta")}
        </h3>
        <p>
          {message(
            locale,
            "Your profile and posts are hidden immediately. For 14 days you can sign in and keep your account; after that, your personal data and content are erased.",
            "Tu perfil y tus publicaciones se ocultan de inmediato. Durante 14 días puedes entrar y conservar tu cuenta; después se borran tus datos personales y tu contenido.",
          )}
        </p>
        <button
          className="button button-outline"
          onClick={() => setOpen("deletion")}
        >
          {message(locale, "Delete my account", "Eliminar mi cuenta")}
        </button>
      </div>
      {open === "sessions" && (
        <ConfirmActionDialog
          locale={locale}
          title={message(
            locale,
            "Close the other sessions?",
            "¿Cerrar las demás sesiones?",
          )}
          description={message(
            locale,
            "The other devices will need your password again. This one stays signed in.",
            "Los demás dispositivos volverán a pedir tu contraseña. Este seguirá conectado.",
          )}
          confirmLabel={message(
            locale,
            "Close other sessions",
            "Cerrar otras sesiones",
          )}
          pendingLabel={message(locale, "Closing…", "Cerrando…")}
          icon={<MonitorX size={17} />}
          onClose={dismiss}
          onConfirm={async () => {
            await api("/me/security/sessions/close-others", { method: "POST" });
            setClosed(true);
          }}
        />
      )}
      {open === "deletion" && (
        <ConfirmActionDialog
          locale={locale}
          title={message(
            locale,
            "Delete your account?",
            "¿Eliminar tu cuenta?",
          )}
          description={message(
            locale,
            "You will be signed out now. Sign in within 14 days if you change your mind.",
            "Se cerrará tu sesión ahora. Entra antes de 14 días si cambias de idea.",
          )}
          confirmLabel={message(
            locale,
            "Delete my account",
            "Eliminar mi cuenta",
          )}
          pendingLabel={message(locale, "Deleting…", "Eliminando…")}
          onClose={dismiss}
          onConfirm={async () => {
            await api("/me/deletion", {
              method: "POST",
              body: JSON.stringify({ password, code }),
            });
            await mutate("account", null, { revalidate: false });
            router.replace("/");
          }}
        >
          <div className="form-stack">
            <PasswordField
              id="deletion-password"
              label={message(locale, "Current password", "Contraseña actual")}
              locale={locale}
              autoComplete="current-password"
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <label>
              {message(
                locale,
                "Authenticator or recovery code, if you use one",
                "Código del autenticador o de recuperación, si lo usas",
              )}
              <input
                value={code}
                maxLength={30}
                autoComplete="one-time-code"
                onChange={(e) => setCode(e.target.value)}
              />
            </label>
          </div>
        </ConfirmActionDialog>
      )}
    </>
  );
}
