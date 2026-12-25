import assert from "node:assert/strict";
import test from "node:test";
import { hostedServicesFromSecrets } from "./monster-services.mjs";

const fixture = () => ({
  "Email:Provider": "Smtp",
  "Email:Smtp:Host": "smtp.example.invalid",
  "Email:Smtp:Port": "587",
  "Email:Smtp:Username": "synthetic-login",
  "Email:Smtp:Password": "synthetic-password",
  "Email:Smtp:FromAddress": "sender@example.invalid",
  "Gifs:Giphy:WebApiKey": "synthetic-web-key",
  "ConnectionStrings:BuzzUp": "must-not-export-database",
  "Media:FFmpeg": "C:/must-not-export/local.exe",
  "Hosting:EvaluationCredentials": "must-not-export-old-access",
});

test("exports SMTP and GIPHY only, excluding local database, paths and old access", () => {
  const services = hostedServicesFromSecrets(fixture());
  assert.deepEqual(Object.keys(services), ["Email", "Gifs"]);
  assert.equal(services.Email.Provider, "Smtp");
  assert.equal(services.Email.Smtp.Port, 587);
  assert.equal(services.Gifs.Giphy.WebApiKey, "synthetic-web-key");
  assert.ok(!JSON.stringify(services).includes("must-not-export"));
});

test("supports nested and flat User Secrets with case-insensitive keys", () => {
  const values = fixture();
  delete values["Email:Smtp:Password"];
  values.email = { smtp: { password: "nested-synthetic-password" } };
  assert.equal(
    hostedServicesFromSecrets(values).Email.Smtp.Password,
    "nested-synthetic-password",
  );
});

test("rejects missing keys without outputting credentials or silently falling back to Local", () => {
  const values = fixture();
  delete values["Gifs:Giphy:WebApiKey"];
  assert.throws(
    () => hostedServicesFromSecrets(values),
    (error) =>
      error.message.includes("Gifs:Giphy:WebApiKey") &&
      !error.message.includes(values["Email:Smtp:Password"]),
  );
  values["Email:Provider"] = "Local";
  assert.throws(() => hostedServicesFromSecrets(values), /Email:Provider=Smtp/);
});

test("rejects an invalid SMTP port", () => {
  const values = fixture();
  values["Email:Smtp:Port"] = "NaN";
  assert.throws(() => hostedServicesFromSecrets(values), /puerto válido/);
});
