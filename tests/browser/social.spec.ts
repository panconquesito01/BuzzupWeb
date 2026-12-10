import { test, expect } from "@playwright/test";
import { readdir, readFile, mkdir } from "node:fs/promises";
import path from "node:path";

test.afterEach(async ({ page }) => {
  try {
    const r = await page.request.get("/api/v1/me");
    if (!r.ok()) return;
    const me = await r.json();
    if (!me.username.startsWith("browser")) return;
    const csrf = await (await page.request.get("/api/v1/security/csrf")).json();
    const feed = await (await page.request.get("/api/v1/feed")).json();
    for (const p of feed.items.filter(
      (p: { authorId: string; body: string }) =>
        p.authorId === me.id && p.body.startsWith("[Browser test "),
    ))
      await page.request.delete(`/api/v1/posts/${p.id}`, {
        headers: { "X-CSRF-TOKEN": csrf.token },
      });
  } catch {}
});

test("registration, email confirmation, private profile and persisted social interactions", async ({
  page,
  request,
  browser,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const stamp = Date.now().toString(36);
  const username = `browser${stamp}`;
  const email = `${username}@example.invalid`;
  const password = "A synthetic private passphrase 42";
  const body = `[Browser test ${stamp}] Una conversación que persiste al recargar.`;
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Tu mundo, un poco más cerca." }),
  ).toBeVisible();
  await expect(
    page.locator("article").filter({ hasText: "Contenido de muestra" }),
  ).toHaveCount(4);
  await page.getByRole("button", { name: "Unirme a BuzzUp" }).click();
  await page
    .getByLabel("Nombres reales", { exact: true })
    .fill("HiddenBrowser");
  await page.getByLabel("Apellidos reales", { exact: true }).fill("Person");
  await page.getByLabel("Nombre de usuario", { exact: true }).fill(username);
  await page.getByLabel("Correo electrónico", { exact: true }).fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page
    .getByLabel("Fecha de nacimiento", { exact: true })
    .fill("1994-04-12");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Confirma tu correo para continuar." }),
  ).toBeVisible();
  const folder = path.resolve(".data/mail");
  const messages = await Promise.all(
    (await readdir(folder)).map(async (f) =>
      JSON.parse(await readFile(path.join(folder, f), "utf8")),
    ),
  );
  const message = messages.find((m) => m.to === email);
  expect(message).toBeTruthy();
  await page.goto(message.verificationUrl);
  await page.getByRole("button", { name: "Confirmar mi cuenta" }).click();
  await expect(
    page.getByText("Cuenta confirmada. Ya puedes entrar."),
  ).toBeVisible();
  await page.getByRole("link", { name: "Volver a BuzzUp" }).click();
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.getByLabel("Correo electrónico", { exact: true }).fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Entrar", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const publicBefore = await request.get(`/api/v1/profiles/${username}`);
  expect(await publicBefore.text()).not.toContain("HiddenBrowser");
  await page
    .getByRole("button", { name: "Crear publicación", exact: true })
    .click();
  await page.getByLabel("Contenido de la publicación").fill(body);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Publicar", exact: true })
    .click();
  const card = page.locator("article").filter({ hasText: body });
  await expect(card).toBeVisible();
  await page.reload();
  await expect(page.locator("article").filter({ hasText: body })).toBeVisible();
  await card.getByRole("button", { name: "Me gusta", exact: true }).click();
  await expect(
    card.getByRole("button", { name: "Me gusta", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await card.getByRole("button", { name: "Guardar", exact: true }).click();
  // A failed optimistic write restores the confirmed state.
  let releaseFailure: (() => void) | undefined;
  await page.route("**/api/v1/posts/*/like", async (route) => {
    await new Promise<void>((resolve) => {
      releaseFailure = resolve;
    });
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ code: "service_unavailable" }),
    });
  });
  const like = card.getByRole("button", { name: "Me gusta", exact: true });
  await expect(like).toBeEnabled();
  await like.click();
  await expect(like).toHaveAttribute("aria-pressed", "false");
  await expect(like).toBeDisabled();
  await expect.poll(() => Boolean(releaseFailure)).toBe(true);
  releaseFailure!();
  await expect(like).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("status")).toContainText("No pudimos conectar");
  await page.unroute("**/api/v1/posts/*/like");
  await expect(
    card.getByRole("button", { name: "Quitar de guardados", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await card.getByRole("button", { name: "Responder", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("textbox", { name: "Responder", exact: true })
    .fill("Respuesta de prueba persistida.");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Responder", exact: true })
    .click();
  await expect(page.getByText("Respuesta de prueba persistida.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Mi perfil", exact: true })
    .first()
    .click();
  await page
    .getByLabel("Mostrar mi nombre real en el perfil y las publicaciones")
    .check();
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(
    await (await request.get(`/api/v1/profiles/${username}`)).text(),
  ).toContain("HiddenBrowser");
  await page
    .getByRole("button", { name: "Mi perfil", exact: true })
    .first()
    .click();
  await page
    .getByLabel("Mostrar mi nombre real en el perfil y las publicaciones")
    .uncheck();
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(
    await (await request.get(`/api/v1/profiles/${username}`)).text(),
  ).not.toContain("HiddenBrowser");
  const csrf = await (await page.request.get("/api/v1/security/csrf")).json();
  const feed = await (await page.request.get("/api/v1/feed")).json();
  const own = feed.items.find((p: { body: string }) => p.body === body);
  await page.request.delete(`/api/v1/posts/${own.id}`, {
    headers: { "X-CSRF-TOKEN": csrf.token },
  });
  const privateBody = `[Browser test ${stamp}] Followers-only cache boundary`;
  const privatePost = await (
    await page.request.post("/api/v1/posts", {
      headers: { "X-CSRF-TOKEN": csrf.token },
      data: {
        requestId: crypto.randomUUID(),
        body: privateBody,
        topic: "general",
        audience: "Followers",
        category: "General",
      },
    })
  ).json();
  await page.request.put(`/api/v1/posts/${privatePost.id}/saved`, {
    headers: { "X-CSRF-TOKEN": csrf.token },
    data: { value: true },
  });
  await page
    .locator(".feed-tabs")
    .getByRole("button", { name: "Guardados", exact: true })
    .click();
  await expect(
    page.locator("article").filter({ hasText: privateBody }),
  ).toBeVisible();
  await page.request.delete(`/api/v1/posts/${privatePost.id}`, {
    headers: { "X-CSRF-TOKEN": csrf.token },
  });
  await page
    .getByRole("button", { name: "Mi perfil", exact: true })
    .first()
    .click();
  await page
    .getByRole("button", { name: "Cerrar sesión", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.locator("article").filter({ hasText: privateBody }),
  ).toHaveCount(0);
  expect(errors).toEqual([]);
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const mobile = await context.newPage();
  await mobile.goto("/");
  await expect(mobile.locator("article").first()).toBeVisible();
  expect(
    await mobile.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await context.close();
});

test("visual desktop, mobile, dark mode and English", async ({
  page,
  browser,
}) => {
  await mkdir(".data/screenshots", { recursive: true });
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto("/");
  await expect(page.locator("article").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: ".data/screenshots/desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Cambiar tema" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.screenshot({ path: ".data/screenshots/dark.png", fullPage: true });
  await page
    .getByRole("button", { name: "Change language to English" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Your world, a little closer." }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const mobile = await context.newPage();
  await mobile.goto("/");
  await expect(mobile.locator("article").first()).toBeVisible();
  await mobile.evaluate(() => document.fonts.ready);
  await mobile.screenshot({
    path: ".data/screenshots/mobile.png",
    fullPage: true,
  });
  expect(
    await mobile.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await context.close();
});

test("density, responsive layout, accessible dialogs and help", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("article").first()).toBeVisible();
  await page
    .getByRole("button", { name: "Vista compacta", exact: true })
    .click();
  await expect(page.locator(".app-shell")).toHaveAttribute(
    "data-density",
    "compact",
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Vista compacta", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Vista cómoda", exact: true }).click();
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator("article").first()).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/ayuda");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Todo listo para empezar.",
  );
  await expect(
    page.getByRole("link", { name: "Volver a BuzzUp" }),
  ).toBeVisible();
});

test("a browser extension attribute on html does not break hydration", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /hydrat|server rendered|server-rendered/i.test(message.text())
    )
      errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const inject = () => {
      if (!document.documentElement) return;
      document.documentElement.setAttribute("data-xt-extension-active", "tfe");
      observer.disconnect();
    };
    const observer = new MutationObserver(inject);
    observer.observe(document, { childList: true });
    inject();
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute(
    "data-xt-extension-active",
    "tfe",
  );
  await expect(page.locator("article").first()).toBeVisible();
  await page.getByRole("button", { name: "Cambiar tema" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("article").first()).toBeVisible();
  expect(errors).toEqual([]);
});
