"use client";
import useSWR from "swr";
import { api, type Locale } from "@/lib/api";
import { errorText } from "@/lib/copy";
import { message } from "@/lib/i18n/messages";
type Entry = {
  id: string;
  moderator: string | null;
  action: string;
  targetKind: string | null;
  targetId: string | null;
  note: string;
  createdAt: string;
};
export function ModerationLog({
  locale,
  version,
}: {
  locale: Locale;
  version: number;
}) {
  const { data, error } = useSWR(
    ["moderation-log", version],
    () => api<Entry[]>("/moderation/log"),
    { shouldRetryOnError: false, keepPreviousData: true },
  );
  const actions: Record<string, string> = {
    remove: message(locale, "Hide content", "Ocultar contenido"),
    restore: message(locale, "Show content again", "Volver a mostrar"),
    suspend: message(locale, "Suspend account", "Suspender cuenta"),
    reactivate: message(locale, "Reactivate account", "Reactivar cuenta"),
    dismiss: message(locale, "Dismiss report", "Descartar denuncia"),
    pause: message(locale, "Pause", "Pausar"),
    resume: message(locale, "Resume", "Reanudar"),
  };
  return (
    <section aria-labelledby="moderation-log">
      <h2 id="moderation-log">
        {message(locale, "Recent decisions", "Decisiones recientes")}
      </h2>
      {error && (
        <p className="form-error" role="alert">
          {errorText(error, locale)}
        </p>
      )}
      {data && !data.length && (
        <p className="settings-muted">
          {message(locale, "No decisions yet.", "Todavía no hay decisiones.")}
        </p>
      )}
      <ul className="moderation-log">
        {data?.map((entry) => {
          const [action, area] = entry.action.split(":");
          return (
            <li key={entry.id}>
              <strong>
                {actions[action] ?? action}
                {area ? ` (${area})` : ""}
              </strong>
              <span>
                @{entry.moderator ?? "—"} ·{" "}
                {new Intl.DateTimeFormat(locale, {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(entry.createdAt))}
              </span>
              {entry.note && <p>{entry.note}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
