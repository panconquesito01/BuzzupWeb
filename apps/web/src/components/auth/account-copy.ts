import { translateRecord } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/api";
const messages = {
  es: {
    welcome: "Tu próxima conversación empieza aquí.",
    connection:
      "Un espacio para tus ideas. Y para las personas que las hacen crecer.",
    privacy: "Tu nombre real es privado. Tú decides qué compartir.",
    secure: "Un paso pequeño. Una cuenta más segura.",
    confirmIntro:
      "Confirma que este correo te pertenece. Después podrás entrar y empezar a descubrir tu gente.",
    confirmReady: "Ya casi estás dentro.",
    confirmSuccess: "Tu cuenta ya está lista.",
    confirmSuccessBody:
      "Correo confirmado. Entra con la contraseña que elegiste al registrarte y empieza la conversación.",
    confirmNote:
      "Este paso confirma tu correo; no inicia sesión automáticamente.",
    confirmMissing: "A este enlace le falta información.",
    confirmMissingBody:
      "Abre el enlace completo del correo o solicita una nueva confirmación desde el acceso.",
    confirmInvalidBody:
      "El enlace puede haber caducado o no ser válido. Solicita uno nuevo sin crear otra cuenta.",
    signin: "Entrar a BuzzUp",
    resend: "Solicitar otro enlace",
    requestTitle: "Recupera tu espacio.",
    requestIntro: "Escribe el correo de tu cuenta y te ayudaremos a volver.",
    requestAction: "Enviarme un enlace",
    requestSent: "Revisa tu correo.",
    requestSentBody:
      "Si el correo corresponde a una cuenta confirmada, recibirá un enlace para elegir otra contraseña. Revisa también spam. Puedes solicitar otro después de un minuto.",
    requestLocal:
      "Esta instalación usa una bandeja local de pruebas. Pide tu enlace al responsable del entorno.",
    requestHelp:
      "El enlace dura una hora y solo se puede usar una vez. Tu contraseña no cambia hasta que elijas una nueva.",
    resetTitle: "Una nueva contraseña. Tu mismo espacio.",
    resetIntro: "Elige una frase que recuerdes y que solo tú conozcas.",
    newPassword: "Nueva contraseña",
    repeatPassword: "Repite la contraseña",
    resetAction: "Guardar nueva contraseña",
    resetSuccess: "Ya puedes volver.",
    resetSuccessBody:
      "Tu contraseña se actualizó. Entra con la nueva; la anterior dejó de funcionar.",
    mismatch: "Las contraseñas no coinciden.",
    resetInvalid: "Este enlace ya se usó, no es válido o ha caducado.",
    forgot: "¿Olvidaste tu contraseña?",
    show: "Mostrar contraseña",
    hide: "Ocultar contraseña",
    caps: "Bloq Mayús está activado.",
  },
  en: {
    welcome: "Your next conversation starts here.",
    connection: "A space for your ideas. And the people who help them grow.",
    privacy: "Your real name is private. You decide what to share.",
    secure: "One small step. A safer account.",
    confirmIntro:
      "Confirm that this email belongs to you. Then sign in and start finding your people.",
    confirmReady: "You're almost in.",
    confirmSuccess: "Your account is ready.",
    confirmSuccessBody:
      "Email confirmed. Sign in with the password you chose when registering and join the conversation.",
    confirmNote:
      "This step confirms your email; it does not sign you in automatically.",
    confirmMissing: "This link is missing some information.",
    confirmMissingBody:
      "Open the full link from your email or request another confirmation from sign-in.",
    confirmInvalidBody:
      "The link may have expired or be invalid. Request a new one without creating another account.",
    signin: "Sign in to BuzzUp",
    resend: "Request another link",
    requestTitle: "Get back to your space.",
    requestIntro: "Enter your account email and we'll help you get back in.",
    requestAction: "Send me a link",
    requestSent: "Check your email.",
    requestSentBody:
      "If the email belongs to a confirmed account, it will receive a link to choose a new password. Check spam too. You can request another after one minute.",
    requestLocal:
      "This installation uses a local test mailbox. Ask the environment administrator for your link.",
    requestHelp:
      "The link lasts one hour and works only once. Your password stays the same until you choose a new one.",
    resetTitle: "A new password. The same space.",
    resetIntro: "Choose a phrase you can remember and only you know.",
    newPassword: "New password",
    repeatPassword: "Repeat password",
    resetAction: "Save new password",
    resetSuccess: "You're ready to come back.",
    resetSuccessBody:
      "Your password has been updated. Sign in with the new one; your old password no longer works.",
    mismatch: "The passwords do not match.",
    resetInvalid: "This link has been used, is invalid or has expired.",
    forgot: "Forgot your password?",
    show: "Show password",
    hide: "Hide password",
    caps: "Caps Lock is on.",
  },
};
export function accountCopy(locale: Locale) {
  return translateRecord(locale, messages.en, messages.es);
}
