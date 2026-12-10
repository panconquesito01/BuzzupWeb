"use client";
import { api, type Account, type Locale, type Media } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { useState, type FormEvent } from "react";
import { useSWRConfig } from "swr";
import { AgreementReview } from "./legal/agreement-review";
import { MediaUploader } from "./media/media-uploader";
import { LockKeyhole, LogOut } from "lucide-react";
export function SettingsForm({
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
  const t = copy(locale);
  function picture(url: string | null | undefined): Media[] {
    if (!url) return [];
    return [
      {
        id: url.split("/").at(-1)!,
        url,
        kind: "image",
        posterUrl: null,
        width: 120,
        height: 120,
        duration: 0,
        alt: "",
      },
    ];
  }
  const [avatar, setAvatar] = useState<Media[]>(() => picture(me.avatarUrl)),
    [cover, setCover] = useState<Media[]>(() => picture(me.coverUrl));
  const [agreementsReady, setAgreementsReady] = useState(!me.needsAgreements);
  const { mutate } = useSWRConfig();
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || uploading) return;
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      await api("/me/profile", {
        method: "PUT",
        body: JSON.stringify({
          bio: f.get("bio"),
          replacePictures: true,
          avatarId: avatar[0]?.id ?? null,
          coverId: cover[0]?.id ?? null,
          showRealName: f.get("showRealName") === "on",
          firstName: f.get("firstName"),
          lastName: f.get("lastName"),
          birthDate: f.get("birthDate"),
        }),
      });
      await onDone();
    } catch (e) {
      setError(errorText(e, locale));
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    if (busy || uploading) return;
    setBusy(true);
    setError("");
    try {
      await onLogout();
    } catch (e) {
      setError(errorText(e, locale));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {!agreementsReady && (
        <section className="upload-agreements">
          <p>
            {locale === "es"
              ? "Para subir tu foto o portada, revisa primero los acuerdos de BuzzUp."
              : "Review the BuzzUp agreements before uploading a profile or cover photo."}
          </p>
          <AgreementReview
            locale={locale}
            onDone={async () => {
              setAgreementsReady(true);
              await mutate("account");
            }}
          />
        </section>
      )}
      <form className="form-stack" onSubmit={submit}>
        <fieldset className="form-fields" disabled={busy || uploading}>
          <div className="profile-picture-edit">
            <h3>{locale === "es" ? "Foto de perfil" : "Profile photo"}</h3>
            <MediaUploader
              locale={locale}
              purpose="Avatar"
              max={1}
              media={avatar}
              onChange={setAvatar}
              onBusyChange={setUploading}
              disabled={busy || !agreementsReady}
            />
            <h3>{locale === "es" ? "Portada" : "Cover photo"}</h3>
            <MediaUploader
              locale={locale}
              purpose="Cover"
              max={1}
              media={cover}
              onChange={setCover}
              onBusyChange={setUploading}
              disabled={busy || !agreementsReady}
            />
          </div>
          <div className="private-data">
            <LockKeyhole size={18} />
            <div>
              <strong>
                {me.firstName} {me.lastName}
              </strong>
              <span>{me.email}</span>
              <span>@{me.username}</span>
            </div>
          </div>
          <div className="form-row">
            <label>
              {t.firstName}
              <input
                name="firstName"
                defaultValue={me.firstName}
                required
                maxLength={60}
              />
            </label>
            <label>
              {t.lastName}
              <input
                name="lastName"
                defaultValue={me.lastName}
                required
                maxLength={60}
              />
            </label>
          </div>
          <label>
            {t.birthDate}
            <input
              type="date"
              name="birthDate"
              defaultValue={me.birthDate}
              required
              min="1900-01-01"
            />
          </label>
          <label>
            {t.bio}
            <textarea
              name="bio"
              defaultValue={me.bio}
              rows={3}
              maxLength={280}
            />
          </label>
          <label className="check-label">
            <input
              name="showRealName"
              type="checkbox"
              defaultChecked={me.showRealName}
            />
            <span>{t.showName}</span>
          </label>
        </fieldset>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="button button-coral" disabled={busy || uploading}>
          {busy ? t.loading : t.saveChanges}
        </button>
        <button
          type="button"
          className="button button-outline"
          disabled={busy || uploading}
          onClick={() => void logout()}
        >
          <LogOut size={17} />
          {t.signout}
        </button>
      </form>
    </>
  );
}
