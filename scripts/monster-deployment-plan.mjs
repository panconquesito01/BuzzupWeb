import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export function selectMonsterTargets(files) {
  const shared = (file) =>
    /^(?:\.github\/workflows\/monster-deploy\.yml|scripts\/(?:build-monster-ci|monster-deployment-plan)\.mjs|scripts\/(?:publish-monster\.ps1|install-monster-webdeploy\.ps1|test-monster-webdeploy\.ps1|monster-webdeploy\.psm1))$/.test(
      file,
    );
  return {
    api: files.some(
      (file) =>
        shared(file) ||
        /^(?:src\/|tests\/BuzzUp\.Tests\/|deploy\/monster\/api\/|global\.json$|Directory\.|NuGet\.Config$|BuzzUp\.sln$)/.test(
          file,
        ),
    ),
    web: files.some(
      (file) =>
        shared(file) ||
        /^(?:apps\/web\/|deploy\/monster\/web\/|package(?:-lock)?\.json$|scripts\/(?:monster-services(?:\.test)?|check-i18n|check-ui-dialogs)\.mjs$)/.test(
          file,
        ),
    ),
  };
}
export function latestSchema(root) {
  return fs
    .readdirSync(
      path.join(root, "src/BuzzUp.Infrastructure/Persistence/Migrations"),
    )
    .filter(
      (file) => /^\d{14}_.+\.cs$/.test(file) && !file.endsWith(".Designer.cs"),
    )
    .sort()
    .at(-1)
    ?.slice(0, -3);
}
export function assertSchema(root, approved) {
  if (!approved || approved !== latestSchema(root))
    throw new Error(
      "La versión de esquema no está confirmada. Revisa/aplica las migraciones y actualiza MONSTER_SCHEMA_VERSION en GitHub Variables. No se restaurará ningún respaldo automáticamente.",
    );
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (process.argv.includes("--check-schema")) {
    assertSchema(process.cwd(), process.env.MONSTER_SCHEMA_VERSION);
    console.info("Versión de esquema confirmada:", latestSchema(process.cwd()));
  } else {
    const event = JSON.parse(
      fs.readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"),
    );
    let selected;
    if (process.env.GITHUB_EVENT_NAME === "workflow_dispatch") {
      const target = event.inputs?.target ?? "ambos";
      if (!["ambos", "api", "web"].includes(target))
        throw new Error("Destino desconocido.");
      selected = { api: target !== "web", web: target !== "api" };
    } else {
      const before = event.before;
      if (before && !/^[a-f0-9]{40}$/.test(before))
        throw new Error("Referencia inicial inválida.");
      const args =
        !before || /^0+$/.test(before)
          ? ["ls-files"]
          : ["diff", "--name-only", "--no-renames", before, "HEAD"];
      const files = execFileSync("git", args, {
        encoding: "utf8",
        windowsHide: true,
      })
        .trim()
        .split(/\r?\n/);
      selected = selectMonsterTargets(files);
    }
    fs.appendFileSync(
      process.env.GITHUB_OUTPUT,
      `api=${selected.api}\nweb=${selected.web}\n`,
    );
    console.info("Componentes seleccionados:", selected);
  }
}
