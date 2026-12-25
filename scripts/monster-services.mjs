import fs from "node:fs";
import path from "node:path";

// Export an explicit allowlist; never copy the whole User Secrets document.
export function hostedServicesFromSecrets(secrets) {
  const flat = new Map();
  function flatten(value, prefix = "") {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      for (const [key, child] of Object.entries(value))
        flatten(child, prefix ? `${prefix}:${key}` : key);
    } else flat.set(prefix.toLowerCase(), value);
  }
  flatten(secrets);
  const get = (key) => flat.get(key.toLowerCase());
  const required = (key) => {
    const value = get(key);
    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.startsWith("CONFIGURAR")
    )
      throw new Error(
        `Falta ${key} en User Secrets. No se generaron ajustes incompletos.`,
      );
    return value;
  };
  if (get("Email:Provider") !== "Smtp")
    throw new Error(
      "Configura Email:Provider=Smtp en User Secrets antes de preparar los servicios alojados.",
    );
  const port = Number(get("Email:Smtp:Port") ?? 587);
  if (!Number.isInteger(port) || port <= 0 || port > 65535)
    throw new Error("Email:Smtp:Port debe ser un puerto válido.");
  return {
    Email: {
      Provider: "Smtp",
      Smtp: {
        Host: required("Email:Smtp:Host"),
        Port: port,
        Username: required("Email:Smtp:Username"),
        Password: required("Email:Smtp:Password"),
        FromAddress: required("Email:Smtp:FromAddress"),
        FromName: get("Email:Smtp:FromName") || "BuzzUp",
      },
    },
    Gifs: { Giphy: { WebApiKey: required("Gifs:Giphy:WebApiKey") } },
  };
}

export function prepareHostedServices(root) {
  if (!process.env.APPDATA)
    throw new Error(
      "No se encontró APPDATA para leer User Secrets de Windows.",
    );
  const source = path.join(
    process.env.APPDATA,
    "Microsoft",
    "UserSecrets",
    "BuzzUp.Api-local-development",
    "secrets.json",
  );
  let secrets;
  try {
    secrets = JSON.parse(
      fs.readFileSync(source, "utf8").replace(/^\uFEFF/, ""),
    );
  } catch {
    // Do not include the original parser error: it can contain secret values.
    throw new Error(
      "No se pudo leer el JSON de User Secrets de BuzzUp.Api. Revísalo desde Visual Studio.",
    );
  }
  const services = hostedServicesFromSecrets(secrets);
  const base = path.join(root, ".data", "deploy", "monster");
  const file = path.join(base, "private-config", "buzzup.services.json");
  const output = path.join(base, "packages", "buzzup.services.json");
  for (const target of [file, output]) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify(services, null, 2), {
      encoding: "utf8",
      mode: 0o600,
    });
  }
  return {
    file,
    output,
    emailProvider: services.Email.Provider,
    giphyEnabled: true,
  };
}
