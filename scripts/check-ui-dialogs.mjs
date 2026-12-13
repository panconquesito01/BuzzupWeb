import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
const app = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../apps/web",
);
const lint = new ESLint({ cwd: app });
const prohibited = [
  'export const run = () => alert("message");',
  'export const run = () => confirm("message");',
  'export const run = () => prompt("message");',
  'export const run = () => window.confirm("message");',
  'export const run = () => window["alert"]("message");',
  'export const run = () => globalThis.prompt("message");',
  'export const run = () => window?.confirm?.("message");',
];
for (const source of prohibited) {
  const [result] = await lint.lintText(source, {
    filePath: "src/native-dialog-regression.ts",
  });
  assert(
    result.messages.some((m) => m.ruleId === "no-alert" && m.severity === 2),
    source,
  );
}
const [local] = await lint.lintText(
  "function confirm() { return true; } export const run = () => confirm();",
  { filePath: "src/native-dialog-regression.ts" },
);
assert(
  !local.messages.some((m) => m.ruleId === "no-alert"),
  "A locally declared confirmation handler is not a browser dialog.",
);
console.log(
  "Native dialog regression: 7 prohibited browser calls rejected; local handler allowed.",
);
