import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
const root = "apps/web/src";
const required = new Set();
function files(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((x) =>
      x.isDirectory()
        ? files(path.join(dir, x.name))
        : [path.join(dir, x.name)],
    )
    .filter((x) => /\.(tsx|ts)$/.test(x));
}
for (const file of files(root)) {
  const ast = ts.createSourceFile(
    file,
    fs.readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    file.endsWith("tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  function collect(node) {
    if (ts.isStringLiteralLike(node) && node.text.length > 3)
      required.add(node.text);
    ts.forEachChild(node, collect);
  }
  function visit(node) {
    if (
      ts.isCallExpression(node) &&
      ["message", "formatMessage"].includes(node.expression.getText(ast)) &&
      node.arguments[1] &&
      ts.isStringLiteralLike(node.arguments[1])
    )
      required.add(node.arguments[1].text);
    if (ts.isPropertyAssignment(node) && node.name.getText(ast) === "en") {
      if (ts.isStringLiteralLike(node.initializer))
        required.add(node.initializer.text);
      if (ts.isObjectLiteralExpression(node.initializer))
        for (const property of node.initializer.properties)
          if (
            ts.isPropertyAssignment(property) &&
            ts.isStringLiteralLike(property.initializer)
          )
            required.add(property.initializer.text);
    }
    if (
      file.includes(`${path.sep}ayuda${path.sep}`) &&
      ts.isConditionalExpression(node) &&
      node.condition.getText(ast) === "en" &&
      ts.isArrayLiteralExpression(node.whenTrue)
    )
      collect(node.whenTrue);
    ts.forEachChild(node, visit);
  }
  visit(ast);
}
const parameters = (value) =>
  [...value.matchAll(/\{\d+\}/g)]
    .map((x) => x[0])
    .sort()
    .join("|");
let failures = 0;
for (const locale of ["pt", "fr", "de", "ru", "zh", "ja"]) {
  const data = JSON.parse(
    fs.readFileSync(`${root}/lib/i18n/messages/${locale}.json`, "utf8"),
  );
  for (const key of required) {
    if (
      typeof data[key] !== "string" ||
      !data[key].trim() ||
      parameters(data[key]) !== parameters(key)
    ) {
      console.error(
        `${locale}: missing translation or invalid parameters: ${key}`,
      );
      failures++;
    }
  }
}
const languages = ["es", "en", "pt", "fr", "de", "ru", "zh", "ja"];
const legal = JSON.parse(fs.readFileSync("content/legal/catalog.json", "utf8"));
let legalSegments = 0;
function inspect(value) {
  if (Array.isArray(value)) {
    value.forEach(inspect);
    return;
  }
  if (!value || typeof value !== "object") return;
  if (typeof value.en === "string") {
    legalSegments++;
    for (const locale of languages) {
      const text = value[locale];
      const untranslated =
        !["es", "en"].includes(locale) &&
        text === value.en &&
        !(locale === "fr" && text === "Identification");
      if (
        typeof text !== "string" ||
        !text.trim() ||
        /ZXQ|\uFFFD/i.test(text) ||
        untranslated
      ) {
        console.error(`Legal locale missing or unresolved: ${locale}`);
        failures++;
      }
    }
  }
  Object.values(value).forEach(inspect);
}
inspect(legal);
const email = JSON.parse(fs.readFileSync("content/email/catalog.json", "utf8"));
for (const locale of languages)
  for (const action of ["confirm", "reset", "attempt"]) {
    const content = email[locale]?.[action];
    if (
      !content ||
      Object.keys(content).length !== 11 ||
      Object.values(content).some(
        (v) => typeof v !== "string" || !v.trim() || /ZXQ/i.test(v),
      ) ||
      /[\r\n]/.test(content.subject)
    ) {
      console.error(`Email catalog incomplete: ${locale}/${action}`);
      failures++;
    }
  }
const allowedText = new Set([
  "BuzzUp",
  "Buzz",
  "Up",
  "GIF",
  "GIF · GIPHY",
  "Powered by GIPHY",
  "Reels",
  "· SHA-256:",
]);
for (const file of files(root)) {
  if (!file.endsWith(".tsx")) continue;
  const src = fs.readFileSync(file, "utf8"),
    ast = ts.createSourceFile(
      file,
      src,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
  function audit(n) {
    if (ts.isJsxText(n)) {
      const text = n.text.trim().replace(/\s+/g, " ");
      if (/[a-záéíóúñ]{3}/i.test(text) && !allowedText.has(text)) {
        console.error(`Unlocalized JSX text: ${file}: ${text}`);
        failures++;
      }
    }
    if (
      ts.isJsxElement(n) &&
      ["select", "datalist"].includes(n.openingElement.tagName.getText(ast))
    ) {
      console.error(`Native dropdown: ${file}`);
      failures++;
    }
    ts.forEachChild(n, audit);
  }
  audit(ast);
}
if (failures) process.exitCode = 1;
else
  console.log(
    `UI catalogs cover ${required.size} messages; ${legal.documents.length} legal documents/${legalSegments} segments and both emails cover all 8 locales; no unlocalized JSX/native dropdowns.`,
  );
