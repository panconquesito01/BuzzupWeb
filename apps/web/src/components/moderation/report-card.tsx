"use client";
import { useState } from "react";
import { EyeOff, Eye, UserX, UserCheck, Check } from "lucide-react";
import Link from "@/components/navigation/localized-link";
import { api, type Locale, type Media } from "@/lib/api";
import { formatMessage, message } from "@/lib/i18n/messages";
import { ConfirmActionDialog } from "@/components/controls/confirm-action-dialog";
import { MediaGallery } from "@/components/media/media-gallery";
import { reportReasons } from "@/components/safety/report-reasons";
export type ReportItem = {
  id: string;
  targetKind: "Post" | "Comment" | "Profile";
  targetId: string;
  reason: string;
  details: string;
  createdAt: string;
  openReports: number;
  username: string | null;
  accountStatus: string | null;
  title: string | null;
  body: string | null;
  postId: string | null;
  hidden: boolean;
  media: Media[];
};
type Action = "remove" | "restore" | "suspend" | "reactivate" | "dismiss";
export function ReportCard({
  item,
  locale,
  onChanged,
}: {
  item: ReportItem;
  locale: Locale;
  onChanged: () => Promise<void>;
}) {
  const [action, setAction] = useState<Action | null>(null),
    [note, setNote] = useState("");
  // Files stay covered until the moderator decides to look.
  const [revealed, setRevealed] = useState(false);
  const labels: Record<Action, string> = {
    remove: message(locale, "Hide content", "Ocultar contenido"),
    restore: message(locale, "Show content again", "Volver a mostrar"),
    suspend: message(locale, "Suspend account", "Suspender cuenta"),
    reactivate: message(locale, "Reactivate account", "Reactivar cuenta"),
    dismiss: message(locale, "Dismiss report", "Descartar denuncia"),
  };
  const kinds = {
    Post: message(locale, "Post", "Publicación"),
    Comment: message(locale, "Comment", "Comentario"),
    Profile: message(locale, "Profile", "Perfil"),
  };
  const choose = (value: Action) => {
    setNote("");
    setAction(value);
  };
  const suspended = item.accountStatus === "suspended";
  return (
    <article className="moderation-card">
      <header>
        <strong>{reportReasons(locale)[item.reason] ?? item.reason}</strong>
        <span>
          {kinds[item.targetKind]} · @{item.username ?? "—"} ·{" "}
          {new Intl.DateTimeFormat(locale, {
            dateStyle: "medium",
            timeStyle: "short",
          }).format(new Date(item.createdAt))}
          {item.openReports > 1 &&
            " · " +
              formatMessage(
                locale,
                "{0} open reports",
                "{0} denuncias abiertas",
                [String(item.openReports)],
              )}
        </span>
      </header>
      {item.details && (
        <blockquote>
          <span>
            {message(locale, "Reporter's note", "Nota de quien denuncia")}
          </span>
          <p>{item.details}</p>
        </blockquote>
      )}
      <div className="moderation-content">
        {item.title && <h3>{item.title}</h3>}
        {item.body && <p>{item.body}</p>}
        {!item.title && !item.body && !item.media.length && (
          <p className="settings-muted">
            {message(locale, "No text to show.", "No hay texto que mostrar.")}
          </p>
        )}
        {!!item.media.length &&
          (revealed ? (
            <MediaGallery media={item.media} locale={locale} />
          ) : (
            <button
              className="button button-outline button-small"
              onClick={() => setRevealed(true)}
            >
              <Eye size={16} />
              {formatMessage(
                locale,
                "Show attached files ({0})",
                "Mostrar archivos adjuntos ({0})",
                [String(item.media.length)],
              )}
            </button>
          ))}
      </div>
      {item.postId && !item.hidden && (
        <Link className="settings-text-link" href={`/post/${item.postId}`}>
          {message(locale, "Open the conversation", "Abrir la conversación")}
        </Link>
      )}
      <footer>
        {item.targetKind !== "Profile" && (
          <button
            className="button button-outline button-small"
            onClick={() => choose(item.hidden ? "restore" : "remove")}
          >
            {item.hidden ? <Eye size={16} /> : <EyeOff size={16} />}
            {item.hidden ? labels.restore : labels.remove}
          </button>
        )}
        <button
          className="button button-outline button-small"
          onClick={() => choose(suspended ? "reactivate" : "suspend")}
        >
          {suspended ? <UserCheck size={16} /> : <UserX size={16} />}
          {suspended ? labels.reactivate : labels.suspend}
        </button>
        <button
          className="button button-outline button-small"
          onClick={() => choose("dismiss")}
        >
          <Check size={16} />
          {labels.dismiss}
        </button>
      </footer>
      {action && (
        <ConfirmActionDialog
          locale={locale}
          title={labels[action]}
          description={message(
            locale,
            "Write the reason. It is saved in the history with your name.",
            "Escribe el motivo. Se guarda en el historial con tu nombre.",
          )}
          confirmLabel={labels[action]}
          pendingLabel={message(locale, "Saving…", "Guardando…")}
          icon={<Check size={17} />}
          onClose={() => setAction(null)}
          onConfirm={async () => {
            await api("/moderation/actions", {
              method: "POST",
              body: JSON.stringify({
                action,
                targetKind: item.targetKind,
                targetId: item.targetId,
                note,
              }),
            });
            await onChanged();
          }}
        >
          <label className="form-stack">
            {message(locale, "Reason", "Motivo")}
            <textarea
              rows={3}
              maxLength={1000}
              required
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        </ConfirmActionDialog>
      )}
    </article>
  );
}
