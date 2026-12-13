"use client";
import { SelectField } from "@/components/controls/select-field";
import { message } from "@/lib/i18n/messages";

import {
  api,
  type Account,
  type Locale,
  type Post,
  type Media,
} from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { useState, useRef, type FormEvent } from "react";
import { Send, ShieldCheck } from "lucide-react";
import { Avatar } from "./ui";
import { CategoryPicker } from "./discovery/category-picker";
import { HashtagEditor } from "./discovery/hashtag-editor";
import { PopularGifs } from "./discovery/popular-gifs";
import { GifPicker } from "./gifs/gif-picker";
import { CatalogGif } from "./gifs/catalog-gif";
import { categoryName } from "@/lib/discovery";
import { MediaUploader } from "./media/media-uploader";
import { useDraftStorage } from "./privacy/draft-storage";
import { functionalAllowed } from "@/lib/cookie-preferences";
type Draft = {
  gifId: string | null;
  body: string;
  topic: string;
  audience: "Public" | "Followers";
  requestId: string;
  media: Media[];
  allowDownloads: boolean;
  isReel: boolean;
};
function readDraft(raw: string | null): Draft {
  const empty: Draft = {
    gifId: null,
    body: "",
    topic: "general",
    audience: "Public",
    requestId: crypto.randomUUID(),
    media: [],
    allowDownloads: false,
    isReel: false,
  };
  if (!raw) return empty;
  try {
    const d = JSON.parse(raw);
    if ((d.version === 2 || d.version === 3) && typeof d.body === "string") {
      const media: Media[] = Array.isArray(d.media)
        ? d.media
            .filter(
              (m: Media) =>
                typeof m.id === "string" &&
                /^[0-9a-f-]{36}$/i.test(m.id) &&
                (m.kind === "image" || m.kind === "video"),
            )
            .slice(0, 4)
            .map((m: Media) => ({
              ...m,
              url: `/api/v1/media/${m.id}`,
              posterUrl:
                m.kind === "video" ? `/api/v1/media/${m.id}/poster` : null,
              alt: typeof m.alt === "string" ? m.alt.slice(0, 500) : "",
            }))
        : [];
      return {
        ...empty,
        body: d.body.slice(0, 10000),
        gifId:
          typeof d.gifId === "string" && /^[a-z0-9]{1,100}$/i.test(d.gifId)
            ? d.gifId
            : null,
        topic: typeof d.topic === "string" ? d.topic.slice(0, 50) : "general",
        audience: d.audience === "Followers" ? "Followers" : "Public",
        requestId:
          typeof d.requestId === "string" &&
          /^[0-9a-f-]{36}$/i.test(d.requestId)
            ? d.requestId
            : empty.requestId,
        media,
        allowDownloads: d.allowDownloads === true,
        isReel: d.isReel === true,
      };
    }
  } catch {}
  return { ...empty, body: raw.slice(0, 10000) };
}
export function ComposeForm({
  me,
  locale,
  onDone,
}: {
  me: Account;
  locale: Locale;
  onDone: (post: Post) => Promise<void>;
}) {
  const t = copy(locale);
  const store = useDraftStorage();
  const key = `buzzup:draft:${me.id}`;
  const [draft, setDraft] = useState(() => readDraft(store.read(key)));
  const latest = useRef(draft);
  const [busy, setBusy] = useState(false),
    [uploading, setUploading] = useState(false),
    [error, setError] = useState("");
  function change(update: Partial<Omit<Draft, "requestId">>) {
    const next = {
      ...latest.current,
      ...update,
      requestId: crypto.randomUUID(),
    };
    latest.current = next;
    setDraft(next);
    store.write(key, JSON.stringify({ version: 3, ...next }));
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (
      busy ||
      uploading ||
      (!draft.body.trim() && !draft.media.length && !draft.gifId)
    )
      return;
    setBusy(true);
    setError("");
    try {
      for (const m of draft.media)
        await api(`/media/${m.id}/description`, {
          method: "PUT",
          body: JSON.stringify({ alt: m.alt }),
        });
      const post = await api<Post>("/posts", {
        method: "POST",
        body: JSON.stringify({
          body: draft.body,
          topic: categoryName(draft.topic),
          gifId: draft.gifId,
          audience: draft.audience,
          requestId: draft.requestId,
          mediaIds: draft.media.map((m) => m.id),
          allowDownloads: draft.allowDownloads,
          isReel: draft.isReel,
          category: "General",
        }),
      });
      store.remove(key);
      await onDone(post);
    } catch (e) {
      setError(errorText(e, locale));
    } finally {
      setBusy(false);
    }
  }
  const disabled = busy || uploading;
  return (
    <form className="compose-form" onSubmit={submit}>
      <div className="compose-scroll form-stack">
        <div className="compose-identity">
          <Avatar name={me.username} src={me.avatarUrl} />
          <strong>@{me.username}</strong>
        </div>
        <HashtagEditor
          value={draft.body}
          onChange={(body) => change({ body })}
          disabled={disabled}
          locale={locale}
          hasAttachment={!!draft.media.length || !!draft.gifId}
        />
        <small className="draft-note">
          {draft.body || draft.media.length
            ? functionalAllowed()
              ? t.draft
              : message(
                  locale,
                  "Draft kept while this session is open",
                  "Borrador conservado mientras esta sesión esté abierta",
                )
            : " "}
          <span>{draft.body.length} / 10 000</span>
        </small>
        <MediaUploader
          disabled={busy || !!draft.gifId}
          locale={locale}
          media={draft.media}
          onChange={(media) =>
            change({
              media,
              isReel:
                media.length === 1 && media[0].kind === "video"
                  ? latest.current.isReel
                  : false,
            })
          }
          onBusyChange={setUploading}
        />
        <div className="compose-gif-tools">
          <GifPicker
            compact={false}
            locale={locale}
            disabled={disabled || !!draft.media.length}
            onSelect={(gifId) =>
              change({ gifId, isReel: false, allowDownloads: false })
            }
          />
          <PopularGifs
            locale={locale}
            disabled={disabled || !!draft.media.length}
            onSelect={(gifId) =>
              change({ gifId, isReel: false, allowDownloads: false })
            }
          />
        </div>
        {draft.gifId && (
          <div className="compose-selected-gif">
            <CatalogGif
              id={draft.gifId}
              locale={locale}
              presentation="preview"
            />
            <button
              type="button"
              disabled={disabled}
              onClick={() => change({ gifId: null })}
            >
              {message(locale, "Remove GIF", "Quitar GIF")}
            </button>
          </div>
        )}
        <div className="form-row">
          <label>
            {t.audience}
            <SelectField
              name="audience"
              aria-label={t.audience}
              value={draft.audience}
              disabled={disabled}
              onValueChange={(selected) =>
                change({ audience: selected as Draft["audience"] })
              }
            >
              <option value="Public">{t.public}</option>
              <option value="Followers">{t.followers}</option>
            </SelectField>
          </label>
          <CategoryPicker
            value={draft.topic}
            onChange={(topic) => change({ topic })}
            locale={locale}
            disabled={disabled}
          />
        </div>
        {draft.media.length > 0 && (
          <label className="check-label">
            <input
              type="checkbox"
              checked={draft.allowDownloads}
              disabled={disabled}
              onChange={(e) => change({ allowDownloads: e.target.checked })}
            />
            <span>
              {message(
                locale,
                "Allow other viewers to download these files",
                "Permitir que quienes puedan ver la publicación descarguen estos archivos",
              )}
            </span>
          </label>
        )}
        {draft.media.length === 1 && draft.media[0].kind === "video" && (
          <label className="check-label">
            <input
              type="checkbox"
              checked={draft.isReel}
              disabled={disabled || draft.media[0].duration > 90}
              onChange={(e) => change({ isReel: e.target.checked })}
            />
            <span>
              {message(
                locale,
                "Publish as a reel (up to 90 seconds)",
                "Publicar como reel (hasta 90 segundos)",
              )}
            </span>
          </label>
        )}
        <p className="form-help">
          <ShieldCheck size={15} />
          {t.restrictedNote}
        </p>
      </div>
      <footer className="compose-footer">
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button
          className="button button-coral"
          disabled={
            disabled ||
            (!draft.body.trim() && !draft.media.length && !draft.gifId)
          }
        >
          {busy ? t.loading : t.publish}
          <Send size={17} />
        </button>
      </footer>
    </form>
  );
}
