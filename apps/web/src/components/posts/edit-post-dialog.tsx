"use client";
import { useSWRConfig } from "swr";
import { useRef, useState } from "react";
import { api, type Account, type Locale, type Post } from "@/lib/api";
import { message } from "@/lib/i18n/messages";
import { copy, errorText } from "@/lib/copy";
import { ComposeForm } from "@/components/compose-form";
import { Sheet } from "@/components/ui";

export function EditPostDialog({
  post,
  me,
  locale,
  onClose,
  onSaved,
}: {
  post: Post;
  me: Account;
  locale: Locale;
  onClose: () => void;
  onSaved: (post: Post) => void;
}) {
  const closeAfterConfirmation = useRef(false);
  const { mutate } = useSWRConfig();
  const [current, setCurrent] = useState(post);
  const [status, setStatus] = useState({ dirty: false, busy: false });
  const [intent, setIntent] = useState<"close" | "reload" | null>(null);
  const [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  const t = copy(locale);
  function close() {
    if (status.busy || loading) return;
    if (status.dirty) {
      setError("");
      setIntent("close");
    } else onClose();
  }
  async function reload() {
    setLoading(true);
    try {
      setCurrent(await api<Post>(`/posts/${current.id}`));
      setStatus({ dirty: false, busy: false });
      setIntent(null);
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      <Sheet
        layer={1}
        open
        onOpenChange={(open) => {
          if (!open) close();
        }}
        layout="compose"
        title={message(locale, "Edit post", "Editar publicación")}
        description={message(
          locale,
          "Update your post. Likes and comments stay with it.",
          "Actualiza tu publicación. Sus me gusta y comentarios se conservan.",
        )}
        closeLabel={t.close}
      >
        <ComposeForm
          key={`${current.id}:${current.revision ?? 0}`}
          me={me}
          locale={locale}
          initialPost={current}
          onStatusChange={setStatus}
          onCancel={close}
          onReload={async () => {
            if (status.dirty) {
              setError("");
              setIntent("reload");
            } else await reload();
          }}
          onDone={async (saved) => {
            onSaved(saved);
            void mutate("discovery").catch(() => {});
            onClose();
          }}
        />
      </Sheet>
      {intent && (
        <Sheet
          layer={2}
          onClosed={() => {
            if (closeAfterConfirmation.current) {
              closeAfterConfirmation.current = false;
              onClose();
            }
          }}
          open
          onOpenChange={(open) => {
            if (!open && !loading) setIntent(null);
          }}
          title={message(
            locale,
            "Discard unsaved changes?",
            "¿Descartar los cambios sin guardar?",
          )}
          description={message(
            locale,
            "Your unsaved changes will be lost.",
            "Se perderán los cambios que no hayas guardado.",
          )}
          closeLabel={t.close}
        >
          <div className="post-discard-actions">
            <button
              type="button"
              className="button button-outline"
              disabled={loading}
              onClick={() => setIntent(null)}
            >
              {t.cancel}
            </button>
            <button
              type="button"
              className="button button-coral"
              disabled={loading}
              onClick={async () => {
                if (intent === "close") {
                  closeAfterConfirmation.current = true;
                  setIntent(null);
                  return;
                }
                setError("");
                try {
                  await reload();
                } catch (e) {
                  setError(errorText(e, locale));
                }
              }}
            >
              {loading
                ? t.loading
                : message(locale, "Discard changes", "Descartar cambios")}
            </button>
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </Sheet>
      )}
    </>
  );
}
