import assert from "node:assert/strict";
import test from "node:test";
import {
  assertSchema,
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
test("an unacknowledged schema blocks the API until the repository variable is updated", () => {
  assert.throws(
    () => assertSchema(process.cwd(), ""),
    /MONSTER_SCHEMA_VERSION/,
  );
  assert.throws(
    () => assertSchema(process.cwd(), "outdated"),
    /MONSTER_SCHEMA_VERSION/,
  );
  assert.doesNotThrow(() =>
    assertSchema(process.cwd(), latestSchema(process.cwd())),
  );
});
