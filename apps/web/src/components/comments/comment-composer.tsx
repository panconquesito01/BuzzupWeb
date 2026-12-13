"use client";
import { message } from "@/lib/i18n/messages";

import { useId, useRef, useState, type FormEvent } from "react";
import { Send, X } from "lucide-react";
import {
  api,
  type Account,
  type Locale,
  type Comment,
  type Media,
} from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { GifPicker } from "@/components/gifs/gif-picker";
import { CatalogGif } from "@/components/gifs/catalog-gif";
import { MediaUploader } from "@/components/media/media-uploader";
import { useDraftStorage } from "@/components/privacy/draft-storage";
type Draft = {
  gifId: string | null;
  body: string;
  requestId: string;
  media: Media[];
  allowDownloads: boolean;
};
export function CommentComposer({
  postId,
  me,
  locale,
  parent,
  onCancelParent,
  onDone,
  initialBody,
  onDraftChange,
}: {
  postId: string;
  me: Account;
  locale: Locale;
  parent: Comment | null;
  onCancelParent: () => void;
  onDone: () => Promise<unknown>;
  initialBody: string;
  onDraftChange: (s: string) => void;
}) {
  const id = useId();
  const key = `buzzup:draft:comment:${me.id}:${postId}:${parent?.id ?? "root"}`,
    storage = useDraftStorage();
  const [state, setState] = useState<Draft>(() => {
    try {
      const raw = JSON.parse(storage.read(key) ?? "null");
      if (
        typeof raw?.body === "string" &&
        /^[0-9a-f-]{36}$/i.test(raw?.requestId ?? "")
      )
        return {
          gifId: typeof raw.gifId === "string" ? raw.gifId : null,
          body: raw.body,
          requestId: raw.requestId,
          media: Array.isArray(raw.media) ? raw.media : [],
          allowDownloads: raw.allowDownloads === true,
        };
    } catch {}
    return {
      gifId: null,
      body: initialBody,
      requestId: crypto.randomUUID(),
      media: [],
      allowDownloads: false,
    };
  });
  const latest = useRef(state),
    sending = useRef(false);
  const [busy, setBusy] = useState(false),
    [uploading, setUploading] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState(false);
  function change(update: Partial<Draft>) {
    const next = {
      ...latest.current,
      ...update,
      requestId: crypto.randomUUID(),
    };
    latest.current = next;
    setState(next);
    storage.write(key, JSON.stringify(next));
    onDraftChange(next.body);
    setSuccess(false);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (
      sending.current ||
      uploading ||
      (!state.body.trim() && !state.media.length && !state.gifId)
    )
      return;
    sending.current = true;
    setBusy(true);
    setError("");
    const current = latest.current;
    try {
      for (const media of current.media)
        await api(`/media/${media.id}/description`, {
          method: "PUT",
          body: JSON.stringify({ alt: media.alt }),
        });
      await api(`/posts/${postId}/comments`, {
        method: "POST",
        body: JSON.stringify({
          requestId: current.requestId,
          body: current.body,
          parentId: parent?.id ?? null,
          mediaIds: current.media.map((m) => m.id),
          allowDownloads: !current.gifId && current.allowDownloads,
          gifId: current.gifId,
        }),
      });
      const empty = {
        gifId: null,
        body: "",
        requestId: crypto.randomUUID(),
        media: [],
        allowDownloads: false,
      };
      latest.current = empty;
      setState(empty);
      storage.remove(key);
      onDraftChange("");
      setSuccess(true);
      await Promise.allSettled([onDone()]);
      onCancelParent();
    } catch (e) {
      setError(errorText(e, locale));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  return (
    <form className="comment-composer" onSubmit={submit}>
      {parent && (
        <div className="comment-replying">
          <span>
            <strong>
              {message(locale, "Replying to ", "Respondiendo a ")}@
              {parent.username}
            </strong>
            <small>
              {parent.body.slice(0, 110) ||
                message(locale, "Attachment", "Archivo adjunto")}
            </small>
          </span>
          <button
            type="button"
            className="icon-button"
            aria-label={copy(locale).cancel}
            disabled={busy || uploading}
            onClick={onCancelParent}
          >
            <X size={15} />
          </button>
        </div>
      )}
      <label className="sr-only" htmlFor={id}>
        {copy(locale).reply}
      </label>
      <textarea
        id={id}
        name="body"
        autoFocus={parent !== null}
        rows={2}
        value={state.body}
        required={!state.media.length && !state.gifId}
        maxLength={3000}
        disabled={busy}
        onChange={(e) => change({ body: e.target.value })}
        placeholder={copy(locale).replyPlaceholder}
      />
      {state.gifId && (
        <div className="selected-catalog-gif">
          <CatalogGif id={state.gifId} locale={locale} />
          <button
            type="button"
            className="icon-button"
            aria-label={message(locale, "Remove GIF", "Quitar GIF")}
            disabled={busy}
            onClick={() => change({ gifId: null })}
          >
            <X size={16} />
          </button>
        </div>
      )}
      <div className="comment-compose-tools">
        <MediaUploader
          locale={locale}
          purpose="Comment"
          compact
          media={state.media}
          onChange={(media) => change({ media })}
          onBusyChange={setUploading}
          disabled={busy || !!state.gifId}
        />
        <GifPicker
          locale={locale}
          disabled={busy || uploading || state.media.length > 0}
          onSelect={(gifId) => change({ gifId })}
        />
        <button
          className="comment-send"
          aria-label={message(locale, "Post comment", "Publicar comentario")}
          title={message(locale, "Post comment", "Publicar comentario")}
          disabled={
            busy ||
            uploading ||
            (!state.body.trim() && !state.media.length && !state.gifId)
          }
        >
          <Send size={18} />
          <span>{busy ? copy(locale).loading : copy(locale).reply}</span>
        </button>
      </div>
      {state.media.length > 0 && (
        <label className="comment-download-choice">
          <input
            type="checkbox"
            checked={state.allowDownloads}
            disabled={busy || uploading}
            onChange={(e) => change({ allowDownloads: e.target.checked })}
          />
          {message(
            locale,
            "Allow downloads of my attachments",
            "Permitir la descarga de mis archivos",
          )}
        </label>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="comment-success" role="status">
          {message(locale, "Comment posted.", "Comentario publicado.")}
        </p>
      )}
    </form>
  );
}
