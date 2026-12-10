import { spawn, execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(root, "apps/web/package.json"));
const children = [];
function run(exe, args, cwd, env = {}) {
  const p = spawn(exe, args, {
    cwd,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  children.push(p);
  p.on("error", (e) => {
    console.error(e.message);
    stop(1);
  });
  p.on("exit", (code) => {
    if (code && !stopping) stop(code);
  });
}
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const c of children) {
    if (c.pid) {
      try {
        if (process.platform === "win32")
          execFileSync("taskkill", ["/PID", String(c.pid), "/T", "/F"], {
            stdio: "ignore",
          });
        else c.kill("SIGTERM");
      } catch {}
    }
  }
  process.exit(code);
}
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
run(
  "dotnet",
  [
    "run",
    "--project",
    "src/BuzzUp.Api",
    "--no-launch-profile",
    "--urls",
    "http://127.0.0.1:5124",
  ],
  root,
  {
    ASPNETCORE_ENVIRONMENT: "Development",
    Development__MailOutbox: path.join(root, ".data/mail"),
  },
);
run(
  process.execPath,
  [require.resolve("next/dist/bin/next"), "dev", "--hostname", "127.0.0.1"],
  path.join(root, "apps/web"),
);
console.log("\nBuzzUp · http://localhost:3000 · local development\n");
