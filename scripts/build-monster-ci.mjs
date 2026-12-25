import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { latestSchema } from "./monster-deployment-plan.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = process.argv[2];
if (!["api", "web"].includes(target))
  throw new Error("Usa build-monster-ci.mjs api|web.");
const base = path.join(root, ".data/deploy/monster/automation");
const output = path.join(base, target);
if (fs.existsSync(output) && fs.readdirSync(output).length)
  throw new Error(
    "La salida de automatización ya existe. Usa una copia de trabajo limpia.",
  );
fs.mkdirSync(output, { recursive: true });
const run = (command, args, options = {}) =>
  execFileSync(command, args, {
    cwd: root,
    stdio: "inherit",
    windowsHide: true,
    ...options,
  });
const revision = process.env.GITHUB_SHA ?? "local";
if (!/^(?:local|[a-f0-9]{40})$/.test(revision))
  throw new Error("Revisión inválida.");
const apiOrigin = "https://buzzup-api.runasp.net";
if (target === "api") {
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
    output,
  ]);
  fs.copyFileSync(
    path.join(root, "deploy/monster/api/web.config"),
    path.join(output, "web.config"),
  );
} else {
  const generated = ["tsconfig.json", "next-env.d.ts"].map((name) =>
    path.join(root, "apps/web", name),
  );
  const originals = generated.map((file) => fs.readFileSync(file));
  try {
    run(
      process.execPath,
      [path.join(root, "node_modules/next/dist/bin/next"), "build"],
      {
        cwd: path.join(root, "apps/web"),
        env: {
          ...process.env,
          API_ORIGIN: apiOrigin,
          BUZZUP_STANDALONE: "1",
          BUZZUP_NEXT_DIST_DIR: ".next-monster",
          NEXT_TELEMETRY_DISABLED: "1",
        },
      },
    );
  } finally {
    generated.forEach((file, index) =>
      fs.writeFileSync(file, originals[index]),
    );
  }
  const dist = path.join(root, "apps/web/.next-monster");
  fs.cpSync(path.join(dist, "standalone"), output, {
    recursive: true,
    dereference: true,
    filter: (source) => !path.basename(source).startsWith(".env"),
  });
  const webApp = path.join(output, "apps/web");
  if (!fs.existsSync(path.join(webApp, "server.js")))
    throw new Error("Revisa la estructura standalone antes de publicar.");
  fs.cpSync(path.join(root, "apps/web/public"), path.join(webApp, "public"), {
    recursive: true,
  });
  fs.cpSync(
    path.join(dist, "static"),
    path.join(webApp, ".next-monster/static"),
    { recursive: true },
  );
  for (const file of ["web.config", "start.cjs"])
    fs.copyFileSync(
      path.join(root, "deploy/monster/web", file),
      path.join(output, file),
    );
}
// Changing web.config also recycles the old IIS/HttpPlatform process after a release.
fs.appendFileSync(
  path.join(output, "web.config"),
  `\n<!-- BuzzUp revision: ${revision} -->\n`,
);
fs.writeFileSync(
  path.join(output, "buzzup-release.json"),
  JSON.stringify({
    revision,
    target,
    schemaVersion: target === "api" ? latestSchema(root) : null,
  }),
);
function inspect(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (
      entry.name.startsWith(".env") ||
      [
        ".git",
        ".data",
        "private",
        "secrets.json",
        "buzzup.settings.json",
        "buzzup.services.json",
        "buzzup-web.settings.json",
        "appsettings.Development.json",
        "app_offline.htm",
      ].includes(entry.name)
    )
      throw new Error(
        "La salida contiene un archivo privado o no publicable. Se bloqueó la publicación.",
      );
    const file = path.join(directory, entry.name);
    if (entry.isSymbolicLink())
      throw new Error("La salida contiene enlaces; revisa el paquete.");
    if (entry.isDirectory()) inspect(file);
  }
}
inspect(output);
console.info("Código público compilado, sin exportar secretos:", output);
