// Hosting entry point. Secrets live beside wwwroot, never inside the deployed website.
const fs = require("node:fs");
const path = require("node:path");
const settings = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../private/buzzup-web.settings.json"), "utf8"));
const api = new URL(settings.API_ORIGIN);
if (api.protocol !== "https:" || api.origin !== settings.API_ORIGIN || api.username || api.password)
  throw new Error("Configure API_ORIGIN as the HTTPS origin of the hosted API.");
process.env.API_ORIGIN = settings.API_ORIGIN;
if (settings.API_PROXY_KEY) {
  if (settings.API_PROXY_KEY.length < 32) throw new Error("API_PROXY_KEY must have at least 32 characters.");
  process.env.API_PROXY_KEY = settings.API_PROXY_KEY;
}
if (settings.CLIENT_IP_HEADER) process.env.BUZZUP_CLIENT_IP_HEADER = settings.CLIENT_IP_HEADER;
process.env.HOSTNAME = "127.0.0.1";
process.env.NODE_ENV = "production";
console.info("BuzzUp evaluation web starting", process.version);
require("./apps/web/server.js");
