import { message } from "@/lib/i18n/messages";
import { api } from "./api";
export type SecurityProof = { password: string; code: string };
function supported() {
  if (
    !window.isSecureContext ||
    typeof PublicKeyCredential === "undefined" ||
    !PublicKeyCredential.parseCreationOptionsFromJSON
  )
    throw new Error("passkey_unsupported");
}
export async function addPasskey(proof: SecurityProof, name: string) {
  supported();
  const options = await api<PublicKeyCredentialCreationOptionsJSON>(
    "/me/security/passkeys/options",
    { method: "POST", body: JSON.stringify(proof) },
  );
  const credential = await navigator.credentials.create({
    publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(options),
  });
  if (!(credential instanceof PublicKeyCredential))
    throw new Error("passkey_cancelled");
  await api("/me/security/passkeys", {
    method: "POST",
    body: JSON.stringify({
      credential: JSON.stringify(credential.toJSON()),
      name,
    }),
  });
}
export async function signInWithPasskey() {
  supported();
  const options = await api<PublicKeyCredentialRequestOptionsJSON>(
    "/auth/passkeys/options",
    { method: "POST", body: "{}" },
  );
  const credential = await navigator.credentials.get({
    publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(options),
  });
  if (!(credential instanceof PublicKeyCredential))
    throw new Error("passkey_cancelled");
  await api("/auth/passkeys/login", {
    method: "POST",
    body: JSON.stringify({ credential: JSON.stringify(credential.toJSON()) }),
  });
}
export function passkeyError(error: unknown, locale: import("./api").Locale) {
  if (
    (error instanceof DOMException &&
      ["NotAllowedError", "AbortError"].includes(error.name)) ||
    (error instanceof Error && error.message === "passkey_cancelled")
  )
    return message(
      locale,
      "Passkey action cancelled. You can try again or use your password.",
      "Se canceló la acción con la passkey. Puedes reintentar o usar tu contraseña.",
    );
  if (error instanceof Error && error.message === "passkey_unsupported")
    return message(
      locale,
      "Passkeys need a compatible browser and HTTPS or localhost. Use your password on this device.",
      "Las passkeys necesitan un navegador compatible y HTTPS o localhost. Usa tu contraseña en este dispositivo.",
    );
  return null;
}
