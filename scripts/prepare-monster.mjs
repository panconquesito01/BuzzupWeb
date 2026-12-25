import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { prepareHostedServices } from "./monster-services.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const base = path.join(root, ".data", "deploy", "monster");
const release = path.join(base, "releases", randomUUID());
const packages = path.join(base, "packages");
const api = path.join(release, "api");
const apiPrivate = path.join(release, "api-private");
const web = path.join(release, "web");
const webPrivate = path.join(release, "web-private");
for (const directory of [api, apiPrivate, web, webPrivate, packages])
  fs.mkdirSync(directory, { recursive: true });
const run = (command, args, options = {}) =>
  execFileSync(command, args, {
    cwd: root,
    stdio: "inherit",
    windowsHide: true,
    ...options,
  });
const json = (file, value) =>
  fs.writeFileSync(file, JSON.stringify(value, null, 2), "utf8");
const apiOnly = process.argv.includes("--api-only");
if (process.argv.slice(2).some((arg) => arg !== "--api-only"))
  throw new Error("Usa prepare-monster.mjs [--api-only].");
const services = prepareHostedServices(root);
const apiOrigin = "https://buzzup-api.runasp.net";
run("dotnet", [
  "publish",
  "src/BuzzUp.Api/BuzzUp.Api.csproj",
  "-c",
  "Release",
  "-r",
  "win-x86",
  "--self-contained",
  "true",
  "-p:EnvironmentName=Evaluation",
  "-o",
  api,
]);
if (fs.existsSync(path.join(api, "appsettings.Development.json")))
  throw new Error("Development settings must never be published.");
fs.copyFileSync(
  path.join(root, "deploy/monster/api/web.config"),
  path.join(api, "web.config"),
);
json(path.join(apiPrivate, "buzzup.settings.json"), {
  ConnectionStrings: {
    BuzzUp:
      "Host=db89828.databaseasp.net;Port=5432;Database=db89828;Username=db89828;Password=CONFIGURAR_EN_MONSTER",
  },
  Hosting: { EvaluationOnly: true },
  AllowedHosts: "buzzup-api.runasp.net",
  Web: { Origin: "https://buzzup-web.runasp.net" },
  Email: { Provider: "Local" },
});
fs.copyFileSync(services.file, path.join(apiPrivate, "buzzup.services.json"));
if (apiOnly) {
  const destination = path.join(release, "buzzup-api.zip");
  run("pwsh.exe", [
    "-NoProfile",
    "-File",
    path.join(root, "scripts/pack-monster.ps1"),
    "-Source",
    api,
    "-Destination",
    destination,
  ]);
  fs.copyFileSync(destination, path.join(packages, "buzzup-api.zip"));
  fs.copyFileSync(
    path.join(root, "deploy/monster/api/app_offline.htm"),
    path.join(packages, "app_offline.htm"),
  );
  json(path.join(packages, "services-update.json"), {
    release,
    deployed: false,
    emailProvider: services.emailProvider,
    giphyEnabled: services.giphyEnabled,
    files: ["buzzup-api.zip", "buzzup.services.json", "app_offline.htm"],
  });
  console.info("Actualización de API y servicios preparada:", packages);
  console.info(
    "Conserva buzzup.settings.json, keys, media y tools existentes en Monster.",
  );
  process.exit(0);
}
fs.mkdirSync(path.join(apiPrivate, "tools"));
for (const name of ["ffmpeg", "ffprobe"]) {
  const executable = execFileSync("where.exe", [`${name}.exe`], {
    encoding: "utf8",
    windowsHide: true,
  })
    .trim()
    .split(/\r?\n/)[0];
  fs.copyFileSync(executable, path.join(apiPrivate, "tools", `${name}.exe`));
}
const buildEnv = {
  ...process.env,
  API_ORIGIN: apiOrigin,
  BUZZUP_STANDALONE: "1",
  BUZZUP_NEXT_DIST_DIR: ".next-monster",
  NEXT_TELEMETRY_DISABLED: "1",
};
const generatedFiles = ["tsconfig.json", "next-env.d.ts"].map((name) =>
  path.join(root, "apps/web", name),
);
const beforeBuild = generatedFiles.map((file) => fs.readFileSync(file));
try {
  run(
    process.execPath,
    [path.join(root, "node_modules", "next", "dist", "bin", "next"), "build"],
    { cwd: path.join(root, "apps/web"), env: buildEnv },
  );
} finally {
  generatedFiles.forEach((file, index) =>
    fs.writeFileSync(file, beforeBuild[index]),
  );
}
const dist = path.join(root, "apps/web/.next-monster");
const standalone = path.join(dist, "standalone");
fs.cpSync(standalone, web, {
  recursive: true,
  dereference: true,
  filter: (source) => !path.basename(source).startsWith(".env"),
});
const webApp = path.join(web, "apps/web");
if (!fs.existsSync(path.join(webApp, "server.js")))
  throw new Error(
    "Standalone server layout changed; review the package before uploading.",
  );
fs.cpSync(path.join(root, "apps/web/public"), path.join(webApp, "public"), {
  recursive: true,
});
fs.cpSync(
  path.join(dist, "static"),
  path.join(webApp, ".next-monster/static"),
  { recursive: true },
);
for (const name of ["web.config", "start.cjs"])
  fs.copyFileSync(
    path.join(root, "deploy/monster/web", name),
    path.join(web, name),
  );
json(path.join(webPrivate, "buzzup-web.settings.json"), {
  API_ORIGIN: apiOrigin,
});
for (const [name, directory] of [
  ["buzzup-api.zip", api],
  ["buzzup-api-private.zip", apiPrivate],
  ["buzzup-web.zip", web],
  ["buzzup-web-private.zip", webPrivate],
]) {
  const destination = path.join(release, name);
  run("pwsh.exe", [
    "-NoProfile",
    "-File",
    path.join(root, "scripts/pack-monster.ps1"),
    "-Source",
    directory,
    "-Destination",
    destination,
  ]);
  fs.copyFileSync(destination, path.join(packages, name));
}
const sourceMigrations = fs
  .readdirSync(
    path.join(root, "src/BuzzUp.Infrastructure/Persistence/Migrations"),
  )
  .filter(
    (name) => /^\d{14}_.+\.cs$/.test(name) && !name.endsWith(".Designer.cs"),
  );
const dump = path.join(base, "database/buzzup.dump");
const verification = JSON.parse(
  fs.readFileSync(path.join(base, "database/verification.json"), "utf8"),
);
if (
  !verification.restored_locally ||
  verification.accounts !== 0 ||
  verification.posts !== 0 ||
  verification.migrations !== sourceMigrations.length
)
  throw new Error(
    "Prepare and verify an empty database dump before publishing.",
  );
fs.copyFileSync(dump, path.join(packages, "buzzup.dump"));
json(path.join(packages, "verification.json"), {
  ...verification,
  apiOrigin,
  webOrigin: "https://buzzup-web.runasp.net",
  release,
  deployed: false,
  emailProvider: services.emailProvider,
  giphyEnabled: services.giphyEnabled,
});
fs.copyFileSync(
  path.join(root, "deploy/monster/api/app_offline.htm"),
  path.join(packages, "app_offline.htm"),
);
console.info("Packages prepared:", packages);
console.info("Servicios alojados: Brevo SMTP y GIPHY Web.");

console.info(
  "Before starting the API, configure ConnectionStrings:BuzzUp in private/buzzup.settings.json on Monster.",
);
