import { test, expect, type Browser, type Page } from "@playwright/test";
import { createHmac } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

// Needs an isolated host: see "Pruebas de navegador" in docs/tecnica/SEGURIDAD_Y_MODERACION.md.
const mail = process.env.BUZZUP_BROWSER_MAIL,
  database = process.env.BUZZUP_BROWSER_DB;
test.skip(!mail || !database, "Requires the isolated browser test host.");
const password = "A synthetic private passphrase 42";

function watch(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => {
    if (/Content Security Policy/i.test(m.text())) problems.push(m.text());
  });
  return problems;
}
async function send(page: Page, method: string, route: string, data?: object) {
  const csrf = await (await page.request.get("/api/v1/security/csrf")).json();
  return page.request.fetch("/api/v1" + route, {
    method,
    data,
    headers: { "X-CSRF-TOKEN": csrf.token },
  });
}
async function member(browser: Browser, name: string, replace = false) {
  const page = await (await browser.newContext({ locale: "es-ES" })).newPage(),
    problems = watch(page);
  const username = name + Date.now().toString(36),
    email = `${username}@example.invalid`;
  await page.goto("/sign-in?lang=es");
  const necessary = page.getByRole("button", { name: /necesarias/i });
  if (await necessary.count()) await necessary.first().click();
  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await page.locator('[name="firstName"]').fill("Synthetic");
  await page.locator('[name="lastName"]').fill("Person");
  await page.locator('[name="username"]').fill(username);
  await page.locator('form [name="email"]').fill(email);
  await page.locator('[name="password"]').fill(password);
  await page.locator('[name="birthDate"]').fill("1994-04-12");
  for (const box of await page
    .locator('form input[type="checkbox"][required]')
    .all())
    await box.check();
  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Confirma tu correo para continuar." }),
  ).toBeVisible();
  const messages = await Promise.all(
    (await readdir(mail!))
      .filter((f) => f.endsWith(".json"))
      .map(async (f) =>
        JSON.parse(await readFile(path.join(mail!, f), "utf8")),
      ),
  );
  const link = new URL(messages.find((m) => m.to === email).verificationUrl);
  expect(link.search).not.toContain("code");
  await page.goto(link.pathname + link.search + link.hash);
  let final = password;
  if (replace) {
    await page.locator("#confirm-password").fill("not the right passphrase");
    await page.getByRole("button", { name: "Confirmar mi cuenta" }).click();
    await expect(page.locator(".form-error")).toContainText(
      "no es la del registro",
    );
    await page.getByRole("button", { name: /crear una nueva/ }).click();
    final = "Another synthetic passphrase 77";
  }
  await page.locator("#confirm-password").fill(final);
  await page.getByRole("button", { name: "Confirmar mi cuenta" }).click();
  await expect(page.getByText("Tu cuenta ya está lista.")).toBeVisible();
  expect(page.url()).not.toContain("code");
  expect(
    (await send(page, "POST", "/auth/login", { email, password: final })).ok(),
  ).toBe(true);
  return { page, problems, username, email, password: final };
}
function totp(key: string) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...key.replace(/\s/g, "").toUpperCase()]
    .map((c) => alphabet.indexOf(c).toString(2).padStart(5, "0"))
    .join("");
  const secret = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const step = Buffer.alloc(8);
  step.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const hash = createHmac("sha1", secret).update(step).digest();
  const at = hash[19] & 15;
  return String((hash.readUInt32BE(at) & 0x7fffffff) % 1000000).padStart(
    6,
    "0",
  );
}
const publish = async (page: Page, body: string) => {
  const r = await send(page, "POST", "/posts", {
    requestId: crypto.randomUUID(),
    body,
    topic: "general",
    audience: "Public",
  });
  expect(r.status(), await r.text()).toBe(201);
  return (await r.json()).id as string;
};

test("report, moderate, block and unblock", async ({ browser }) => {
  test.setTimeout(150000);
  const author = await member(browser, "author"),
    reader = await member(browser, "reader", true),
    staff = await member(browser, "staff");
  const body = "Synthetic reported post " + author.username;
  const id = await publish(author.page, body);

  await reader.page.goto("/?lang=es");
  const card = () => reader.page.locator("article").filter({ hasText: body });
  await card().getByLabel("Más opciones").click();
  await card().getByRole("button", { name: "Denunciar" }).click();
  const dialog = reader.page.getByRole("dialog");
  await dialog.getByRole("combobox").click();
  await reader.page.getByRole("option", { name: "Spam o estafa" }).click();
  await dialog.getByRole("textbox").fill("Synthetic note");
  await dialog.getByRole("button", { name: "Enviar denuncia" }).click();
  await expect(reader.page.getByText("Denuncia guardada")).toBeVisible();
  await reader.page.keyboard.press("Escape");

  await reader.page.goto("/moderation?lang=es");
  await expect(reader.page.getByText("solo para el equipo")).toBeVisible();
  execFileSync("dotnet", [
    "run",
    "tests/browser/set-role.cs",
    "--",
    database!,
    staff.username,
    "moderator",
  ]);
  const setup = await (
    await send(staff.page, "POST", "/me/security/authenticator/setup", {
      password: staff.password,
      code: "",
    })
  ).json();
  expect(
    (
      await send(staff.page, "POST", "/me/security/authenticator/enable", {
        password: staff.password,
        code: totp(setup.key),
      })
    ).ok(),
  ).toBe(true);
  await staff.page.goto("/moderation?lang=es");
  const report = staff.page
    .locator(".moderation-card")
    .filter({ hasText: body });
  await expect(report).toContainText("Synthetic note");
  await report.getByRole("button", { name: "Ocultar contenido" }).click();
  const confirm = staff.page.getByRole("alertdialog");
  await confirm.getByRole("button", { name: "Ocultar contenido" }).click();
  await expect(confirm.locator(".form-error")).toContainText(
    "Escribe el motivo",
  );
  await confirm.getByRole("textbox").fill("Synthetic decision");
  await confirm.getByRole("button", { name: "Ocultar contenido" }).click();
  await expect(report).toHaveCount(0);
  await expect(staff.page.locator(".moderation-log")).toContainText(
    "Synthetic decision",
  );
  await staff.page.screenshot({
    path: "test-results/moderation.png",
    fullPage: true,
  });
  expect((await reader.page.request.get(`/api/v1/posts/${id}`)).status()).toBe(
    404,
  );

  await reader.page.goto(`/u/${author.username}?lang=es`);
  await reader.page.getByLabel("Opciones del perfil").click();
  await reader.page.getByRole("button", { name: /^Bloquear a/ }).click();
  await reader.page.screenshot({ path: "test-results/block.png" });
  await reader.page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Bloquear", exact: true })
    .click();
  await expect
    .poll(async () =>
      (
        await reader.page.request.get(`/api/v1/profiles/${author.username}`)
      ).status(),
    )
    .toBe(404);
  await reader.page.setViewportSize({ width: 390, height: 844 });
  await reader.page.goto("/settings?section=privacy&lang=en");
  await reader.page
    .getByRole("button", { name: `Unblock @${author.username}` })
    .click();
  await expect(
    reader.page.getByText("You have not blocked anyone."),
  ).toBeVisible();
  await reader.page.screenshot({
    path: "test-results/privacy-mobile.png",
    fullPage: true,
  });
  for (const m of [author, reader, staff]) expect(m.problems).toEqual([]);
});

test("account deletion can be undone and drafts are offered on sign out", async ({
  browser,
}) => {
  test.setTimeout(90000);
  const me = await member(browser, "leaver"),
    page = me.page;
  await page.goto("/settings?section=account&lang=es");
  await page.getByRole("button", { name: "Cerrar otras sesiones" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Cerrar otras sesiones" })
    .click();
  await expect(page.getByText("Se cerraron las demás sesiones.")).toBeVisible();
  await page.getByRole("button", { name: "Eliminar mi cuenta" }).click();
  const dialog = page.getByRole("alertdialog");
  await dialog.locator("#deletion-password").fill("wrong");
  await dialog.getByRole("button", { name: "Eliminar mi cuenta" }).click();
  await expect(dialog.locator(".form-error")).toBeVisible();
  await dialog.locator("#deletion-password").fill(me.password);
  await dialog.getByRole("button", { name: "Eliminar mi cuenta" }).click();
  await expect
    .poll(async () => (await page.request.get("/api/v1/me")).status())
    .toBe(401);
  await page.goto("/sign-in?lang=es");
  await page.locator('form [name="email"]').fill(me.email);
  await page.locator('[name="password"]').fill(me.password);
  await page
    .locator("form")
    .getByRole("button", { name: "Entrar", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Conservar mi cuenta y entrar" })
    .click();
  await expect
    .poll(async () => (await page.request.get("/api/v1/me")).status())
    .toBe(200);

  const account = await (await page.request.get("/api/v1/me")).json();
  await page.goto("/settings?section=account&lang=es");
  const key = `buzzup:draft:${account.id}`;
  await page.evaluate((k) => localStorage.setItem(k, "{}"), key);
  await page.getByRole("button", { name: "Cerrar sesión" }).last().click();
  await page
    .getByRole("button", { name: "Eliminar borradores y salir" })
    .click();
  await expect
    .poll(async () => (await page.request.get("/api/v1/me")).status())
    .toBe(401);
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBeNull();
  expect(me.problems).toEqual([]);
});

test("security headers and scripts", async ({ page }) => {
  const problems = watch(page);
  const first = (await page.goto("/?lang=en"))!.headers(),
    second = (await page.request.get("/")).headers();
  expect(first["content-security-policy"]).toContain("'strict-dynamic'");
  expect(first["content-security-policy"]).not.toContain("unsafe-eval");
  expect(first["content-security-policy"]).not.toBe(
    second["content-security-policy"],
  );
  expect(first["strict-transport-security"]).toContain("max-age=");
  expect(first["permissions-policy"]).toContain("camera=()");
  const api = await page.request.get("/api/v1/feed");
  expect(api.headers()["content-security-policy"]).toContain(
    "default-src 'none'",
  );
  for (const route of [
    "/ayuda",
    "/reels",
    "/legal",
    "/sign-in",
    "/reset-password",
    "/moderation",
  ]) {
    await page.goto(route + "?lang=en");
    await expect(page.locator("h1, h2").first()).toBeVisible();
  }
  expect(problems).toEqual([]);
});
