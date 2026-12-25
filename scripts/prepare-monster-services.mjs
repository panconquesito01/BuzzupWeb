import path from "node:path";
import { fileURLToPath } from "node:url";
import { prepareHostedServices } from "./monster-services.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const result = prepareHostedServices(root);
console.info("Servicios preparados: Brevo SMTP y GIPHY Web.");
console.info("Archivo privado para /private de la API:", result.output);
console.info(
  "No reemplaza la conexión PostgreSQL. Reinicia la API después de subirlo.",
);
