"use client";
import { SelectField } from "@/components/controls/select-field";
import { locales } from "@/lib/i18n/locales";
import { message } from "@/lib/i18n/messages";

import type { ProfileDetails } from "@/lib/profile";
import type { Locale } from "@/lib/api";
function Visibility({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <label className="profile-field-visibility">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}
export function ProfileDetailsFields({
  value,
  onChange,
  locale,
  section,
}: {
  value: ProfileDetails;
  onChange: (value: ProfileDetails) => void;
  locale: Locale;
  section: "presentation" | "personal";
}) {
  function set<K extends keyof ProfileDetails>(key: K, v: ProfileDetails[K]) {
    onChange({ ...value, [key]: v });
  }
  const publicLabel = message(
    locale,
    "Show on my public profile",
    "Mostrar en mi perfil público",
  );
  return section === "presentation" ? (
    <div className="profile-detail-fields">
      <div className="profile-field">
        <label>
          {message(locale, "Pronouns", "Pronombres")}
          <input
            value={value.pronouns}
            maxLength={40}
            placeholder={message(
              locale,
              "For example: she/her",
              "Por ejemplo: él / ella / elle",
            )}
            onChange={(e) => set("pronouns", e.target.value)}
          />
        </label>
        <Visibility
          checked={value.showPronouns}
          onChange={(v) => set("showPronouns", v)}
          label={publicLabel}
        />
      </div>
      <div className="profile-field">
        <label>
          {message(locale, "Website", "Sitio web")}
          <input
            type="url"
            value={value.website}
            maxLength={300}
            placeholder="https://"
            onChange={(e) => set("website", e.target.value)}
          />
        </label>
        <Visibility
          checked={value.showWebsite}
          onChange={(v) => set("showWebsite", v)}
          label={publicLabel}
        />
      </div>
      <div className="profile-field">
        <label>
          {message(locale, "Interests", "Intereses")}
          <input
            value={value.interests.join(", ")}
            maxLength={320}
            placeholder={message(
              locale,
              "Music, design, technology…",
              "Música, diseño, tecnología…",
            )}
            onChange={(e) =>
              set(
                "interests",
                e.target.value.split(",").map((v) => v.trimStart()),
              )
            }
          />
        </label>
        <small>
          {message(
            locale,
            "Separate with commas. Up to 10 interests, 30 characters each.",
            "Sepáralos con comas. Hasta 10 intereses de 30 caracteres.",
          )}
        </small>
        <Visibility
          checked={value.showInterests}
          onChange={(v) => set("showInterests", v)}
          label={publicLabel}
        />
      </div>
      <label>
        {message(locale, "Preferred language", "Idioma preferido")}
        <SelectField
          aria-label={message(locale, "Preferred language", "Idioma preferido")}
          value={value.locale}
          onValueChange={(selected) => set("locale", selected as Locale)}
        >
          {locales.map((l) => (
            <option key={l.code} value={l.code} lang={l.code}>
              {l.name}
            </option>
          ))}
        </SelectField>
      </label>
    </div>
  ) : (
    <div className="profile-detail-fields">
      <div className="profile-field">
        <label>
          {message(locale, "Gender (optional)", "Género (opcional)")}
          <input
            value={value.gender}
            maxLength={60}
            placeholder={message(
              locale,
              "Describe it in your own words",
              "Descríbelo con tus palabras",
            )}
            onChange={(e) => set("gender", e.target.value)}
          />
        </label>
        <Visibility
          checked={value.showGender}
          onChange={(v) => set("showGender", v)}
          label={publicLabel}
        />
      </div>
      <div className="profile-field">
        <div className="form-row">
          <label>
            {message(locale, "Country", "País")}
            <input
              value={value.country}
              autoComplete="country-name"
              maxLength={80}
              onChange={(e) => set("country", e.target.value)}
            />
          </label>
          <label>
            {message(locale, "City", "Ciudad")}
            <input
              value={value.city}
              autoComplete="address-level2"
              maxLength={80}
              onChange={(e) => set("city", e.target.value)}
            />
          </label>
        </div>
        <Visibility
          checked={value.showLocation}
          onChange={(v) => set("showLocation", v)}
          label={publicLabel}
        />
      </div>
      <label>
        {message(
          locale,
          "Secondary phone (private)",
          "Teléfono secundario (privado)",
        )}
        <input
          aria-label={message(
            locale,
            "Secondary phone (private)",
            "Teléfono secundario (privado)",
          )}
          type="tel"
          value={value.secondaryPhone}
          autoComplete="tel"
          maxLength={16}
          placeholder="+573001234567"
          onChange={(e) => set("secondaryPhone", e.target.value)}
        />
        <small>
          {message(
            locale,
            "Include the country code. This number is not verified and cannot recover your account by SMS.",
            "Incluye el código de país. Este número no está verificado y no permite recuperar la cuenta por SMS.",
          )}
        </small>
      </label>
      <label className="profile-field-visibility">
        <input
          type="checkbox"
          checked={value.commercialConsent}
          onChange={(e) => set("commercialConsent", e.target.checked)}
        />
        <span>
          {message(
            locale,
            "I want to receive commercial updates from BuzzUp by email. Optional; I can withdraw this choice here at any time.",
            "Quiero recibir novedades comerciales de BuzzUp por correo. Es opcional y puedo retirar esta elección aquí en cualquier momento.",
          )}
        </span>
      </label>
    </div>
  );
}
