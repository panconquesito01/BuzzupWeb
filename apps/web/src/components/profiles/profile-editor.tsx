"use client";
import { message } from "@/lib/i18n/messages";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { LockKeyhole, Check, LogOut } from "lucide-react";
import { useSWRConfig } from "swr";
import {
  api,
  ApiError,
  type Account,
  type Media,
  type Locale,
} from "@/lib/api";
import { detailsOf, mediaId } from "@/lib/profile";
import { cropStill, type ImageCrop } from "@/lib/image-crop";
import { errorText } from "@/lib/copy";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { RegistrationAgreements } from "@/components/legal/registration-agreements";
import { agreementsFromForm } from "@/lib/legal-catalog";
import Link from "@/components/navigation/localized-link";
import { ProfileMediaEditor } from "./profile-media-editor";
import { ProfileImageCropper } from "./profile-image-cropper";
import { ProfileDetailsFields } from "./profile-details-fields";
export function ProfileEditor({
  me,
  locale,
  onDone,
  onLogout,
}: {
  me: Account;
  locale: Locale;
  onDone: () => Promise<void>;
  onLogout: () => Promise<void>;
}) {
  const profileFormId = useId();
  const { mutate } = useSWRConfig(),
    { setLocale } = useSitePreferences();
  const [ready, setReady] = useState(!me.needsAgreements),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [tab, setTab] = useState<"presentation" | "personal">("presentation");
  const [details, setDetails] = useState(() => detailsOf(me)),
    [firstName, setFirstName] = useState(me.firstName),
    [lastName, setLastName] = useState(me.lastName),
    [birthDate, setBirthDate] = useState(me.birthDate),
    [bio, setBio] = useState(me.bio),
    [showRealName, setShowRealName] = useState(me.showRealName);
  const [avatar, setAvatar] = useState({
      id: mediaId(me.avatarUrl),
      url: me.avatarUrl ?? null,
    }),
    [cover, setCover] = useState({
      id: mediaId(me.coverUrl),
      url: me.coverUrl ?? null,
    });
  const [source, setSource] = useState<{
      file: File;
      url: string;
      cover: boolean;
    } | null>(null),
    lock = useRef(false),
    abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (!source) return;
    return () => URL.revokeObjectURL(source.url);
  }, [source]);
  function pick(file: File, isCover: boolean) {
    if (lock.current) return;
    setError("");
    if (
      !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(
        file.type,
      ) ||
      file.size > 8 * 1024 * 1024
    ) {
      setError(
        message(
          locale,
          "Choose a JPEG, PNG, WebP or GIF up to 8 MB.",
          "Elige una imagen JPEG, PNG, WebP o GIF de hasta 8 MB.",
        ),
      );
      return;
    }
    setSource({ file, url: URL.createObjectURL(file), cover: isCover });
  }
  async function crop(value: ImageCrop) {
    if (!source || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    abort.current = new AbortController();
    try {
      const gif = source.file.type === "image/gif",
        file = gif
          ? source.file
          : await cropStill(source.file, value, source.cover),
        data = new FormData();
      data.set("file", file);
      data.set("purpose", source.cover ? "Cover" : "Avatar");
      data.set(
        "alt",
        source.cover
          ? message(locale, "Profile cover", "Portada del perfil")
          : message(locale, "Profile photo", "Foto de perfil"),
      );
      if (gif) data.set("crop", JSON.stringify(value));
      const media = await api<Media>("/media/uploads", {
        method: "POST",
        body: data,
        signal: abort.current.signal,
      });
      const selected = {
        id: media.id,
        url: media.url + (media.kind === "gif" ? "?animated=1" : ""),
      };
      if (source.cover) setCover(selected);
      else setAvatar(selected);
      setSource(null);
    } catch (e) {
      if (!abort.current.signal.aborted) setError(errorText(e, locale));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const agreements = ready
      ? null
      : agreementsFromForm(new FormData(event.currentTarget));
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      if (agreements) {
        await api("/me/agreements", {
          method: "POST",
          body: JSON.stringify({ agreements, locale }),
        });
        setReady(true);
        await mutate("account");
      }
      await api("/me/profile", {
        method: "PUT",
        body: JSON.stringify({
          bio,
          showRealName,
          firstName,
          lastName,
          birthDate,
          details,
          avatarId: avatar.id,
          coverId: cover.id,
          replacePictures: true,
          expectedRevision: me.revision,
        }),
      });
      setLocale(details.locale);
      await mutate(
        (key) =>
          Array.isArray(key) &&
          ["feed", "profile", "post", "reels"].includes(String(key[0])),
        undefined,
        { revalidate: true },
      );
      await onDone();
    } catch (e) {
      if (
        e instanceof ApiError &&
        ["agreements_required", "agreements_outdated"].includes(e.code)
      )
        setReady(false);
      setError(
        e instanceof ApiError && e.code === "profile_changed"
          ? message(
              locale,
              "Your profile changed in another window. Reopen this editor to review the latest version.",
              "Tu perfil cambió en otra ventana. Vuelve a abrir el editor para revisar la versión más reciente.",
            )
          : errorText(e, locale),
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  if (source)
    return (
      <ProfileImageCropper
        file={source.file}
        url={source.url}
        cover={source.cover}
        locale={locale}
        busy={busy}
        error={error}
        onApply={(value) => void crop(value)}
        onCancel={() => {
          setSource(null);
          setError("");
        }}
      />
    );
  return (
    <div className="profile-editor">
      {!ready && (
        <section className="profile-agreements">
          <p>
            {message(
              locale,
              "Select the four agreements and choose Save changes. This also saves your agreements and enables photo updates.",
              "Marca los cuatro acuerdos y elige Guardar cambios. También se guardarán tus acuerdos y podrás actualizar tus fotos.",
            )}
          </p>
          <fieldset className="form-fields" disabled={busy}>
            <RegistrationAgreements locale={locale} formId={profileFormId} />
          </fieldset>
        </section>
      )}
      {ready && (
        <p className="profile-agreement-status" role="status">
          <Check size={16} />
          {message(
            locale,
            "Legal agreements saved",
            "Acuerdos legales guardados",
          )}{" "}
          <Link href="/settings?section=agreements">
            {message(locale, "View", "Ver")}
          </Link>
        </p>
      )}
      <ProfileMediaEditor
        avatar={avatar.url}
        cover={cover.url}
        username={me.username}
        locale={locale}
        disabled={busy || !ready}
        onPick={pick}
        onRemove={(isCover) =>
          isCover
            ? setCover({ id: null, url: null })
            : setAvatar({ id: null, url: null })
        }
      />
      <nav
        className="profile-editor-tabs"
        aria-label={message(locale, "Profile sections", "Secciones del perfil")}
      >
        <button
          type="button"
          aria-pressed={tab === "presentation"}
          onClick={() => setTab("presentation")}
        >
          {message(locale, "Presentation", "Presentación")}
        </button>
        <button
          type="button"
          aria-pressed={tab === "personal"}
          onClick={() => setTab("personal")}
        >
          <LockKeyhole size={15} />
          {message(locale, "Personal data", "Datos personales")}
        </button>
      </nav>
      <form id={profileFormId} onSubmit={save} className="profile-editor-form">
        <fieldset disabled={busy} className="form-fields profile-editor-fields">
          <div className="profile-section-intro">
            <h3>
              {tab === "presentation"
                ? message(locale, "Tell your story", "Cuenta quién eres")
                : message(
                    locale,
                    "You control your information",
                    "Tú decides qué compartes",
                  )}
            </h3>
            <p>
              {tab === "presentation"
                ? message(
                    locale,
                    "These details are optional. Choose what others can see.",
                    "Estos datos son opcionales. Elige cuáles pueden ver los demás.",
                  )
                : message(
                    locale,
                    "Your email, birthday and secondary phone always stay private.",
                    "Tu correo, fecha de nacimiento y teléfono secundario siempre son privados.",
                  )}
            </p>
          </div>
          {tab === "presentation" ? (
            <label>
              {message(locale, "Bio", "Biografía")}
              <textarea
                aria-label={message(locale, "Bio", "Biografía")}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={280}
                rows={3}
                placeholder={message(
                  locale,
                  "A little about you…",
                  "Un poco sobre ti…",
                )}
              />
              <small className="profile-character-count" aria-hidden="true">
                {bio.length}/280
              </small>
            </label>
          ) : (
            <>
              <div className="profile-private-note">
                <LockKeyhole size={18} />
                <div>
                  <strong>
                    {message(
                      locale,
                      "Private account information",
                      "Información privada de la cuenta",
                    )}
                  </strong>
                  <span>{me.email}</span>
                </div>
              </div>
              <div className="form-row">
                <label>
                  {message(locale, "First names", "Nombres reales")}
                  <input
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                    maxLength={60}
                    autoComplete="given-name"
                  />
                </label>
                <label>
                  {message(locale, "Last names", "Apellidos reales")}
                  <input
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                    maxLength={60}
                    autoComplete="family-name"
                  />
                </label>
              </div>
              <label>
                {message(locale, "Date of birth", "Fecha de nacimiento")}
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  required
                  min="1900-01-01"
                />
              </label>
              <label className="profile-field-visibility">
                <input
                  type="checkbox"
                  checked={showRealName}
                  onChange={(e) => setShowRealName(e.target.checked)}
                />
                <span>
                  {message(
                    locale,
                    "Show my real name publicly",
                    "Mostrar mi nombre real públicamente",
                  )}
                </span>
              </label>
            </>
          )}
          <ProfileDetailsFields
            value={details}
            onChange={setDetails}
            locale={locale}
            section={tab}
          />
        </fieldset>
        {error && (
          <p className="form-error profile-editor-error" role="alert">
            {error}
          </p>
        )}
        <div className="profile-editor-footer">
          <p>
            <Check size={16} />
            {message(
              locale,
              "Changes apply when you save.",
              "Los cambios se aplican al guardar.",
            )}
          </p>
          <button className="button button-ink" disabled={busy}>
            {busy
              ? message(locale, "Saving…", "Guardando…")
              : message(locale, "Save changes", "Guardar cambios")}
          </button>
        </div>
      </form>
      <button
        type="button"
        className="profile-editor-signout"
        disabled={busy}
        onClick={async () => {
          if (lock.current) return;
          lock.current = true;
          setBusy(true);
          try {
            await onLogout();
          } catch (e) {
            setError(errorText(e, locale));
          } finally {
            lock.current = false;
            setBusy(false);
          }
        }}
      >
        <LogOut size={15} />
        {message(locale, "Sign out", "Cerrar sesión")}
      </button>
    </div>
  );
}
