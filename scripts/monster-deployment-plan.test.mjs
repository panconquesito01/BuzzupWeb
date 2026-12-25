import assert from "node:assert/strict";
import test from "node:test";
import {
  latestSchema,
  selectMonsterTargets,
} from "./monster-deployment-plan.mjs";

test("documentation does not deploy code", () =>
  assert.deepEqual(
    selectMonsterTargets(["README.md", "docs/tecnica/DESPLIEGUE_MONSTER.md"]),
    { api: false, web: false },
  ));
test("API, frontend and shared changes select the right sites", () => {
  assert.deepEqual(selectMonsterTargets(["src/BuzzUp.Api/Program.cs"]), {
    api: true,
    web: false,
  });
  assert.deepEqual(selectMonsterTargets(["apps/web/src/app/page.tsx"]), {
    api: false,
    web: true,
  });
  assert.deepEqual(selectMonsterTargets(["scripts/publish-monster.ps1"]), {
    api: true,
    web: true,
  });
});
test("installer changes update both sites", () => {
  assert.deepEqual(
    selectMonsterTargets(["scripts/install-monster-webdeploy.ps1"]),
    { api: true, web: true },
  );
});
test("WebDeploy regression changes select both sites", () => {
  assert.deepEqual(
    selectMonsterTargets(["scripts/test-monster-webdeploy.ps1"]),
    { api: true, web: true },
  );
});
test("the build records the newest migration", () => {
  assert.match(latestSchema(process.cwd()), /^\d{14}_\w+$/);
});
