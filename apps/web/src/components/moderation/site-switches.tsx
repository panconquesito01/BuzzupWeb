"use client";
import { useState } from "react";
import useSWR from "swr";
import { Pause, Play } from "lucide-react";
import { api, type Locale } from "@/lib/api";
import { errorText } from "@/lib/copy";
import { message } from "@/lib/i18n/messages";
import { ConfirmActionDialog } from "@/components/controls/confirm-action-dialog";
type Switch = { name: string; paused: boolean };
export function SiteSwitches({
  locale,
  onChanged,
}: {
  locale: Locale;
  onChanged: () => void;
}) {
  const { data, error, mutate } = useSWR(
    "moderation-switches",
    () => api<Switch[]>("/moderation/switches"),
    { shouldRetryOnError: false },
  );
  const [selected, setSelected] = useState<Switch | null>(null);
  const names: Record<string, string> = {
    registration: message(locale, "New accounts", "Cuentas nuevas"),
    uploads: message(locale, "File uploads", "Subida de archivos"),
    publishing: message(
      locale,
      "Posts and comments",
      "Publicaciones y comentarios",
    ),
  };
  const pause = message(locale, "Pause", "Pausar"),
    resume = message(locale, "Resume", "Reanudar");
  return (
    <section aria-labelledby="moderation-switches">
      <h2 id="moderation-switches">
        {message(locale, "Emergency pauses", "Pausas de emergencia")}
      </h2>
      <p className="settings-muted">
        {message(
          locale,
          "A pause stops new activity for everyone. Reading keeps working.",
          "Una pausa detiene la actividad nueva de todos. Leer sigue funcionando.",
        )}
      </p>
      {error && (
        <p className="form-error" role="alert">
          {errorText(error, locale)}
        </p>
      )}
      <ul className="blocked-list">
        {data?.map((item) => (
          <li key={item.name}>
            <span>
              <strong>{names[item.name] ?? item.name}</strong>{" "}
              <small>
                {item.paused
                  ? message(locale, "Paused", "En pausa")
                  : message(locale, "Working", "Funcionando")}
              </small>
            </span>
            <button
              className="button button-outline button-small"
              aria-label={`${item.paused ? resume : pause}: ${names[item.name] ?? item.name}`}
              onClick={() => setSelected(item)}
            >
              {item.paused ? <Play size={16} /> : <Pause size={16} />}
              {item.paused ? resume : pause}
            </button>
          </li>
        ))}
      </ul>
      {selected && (
        <ConfirmActionDialog
          locale={locale}
          title={`${selected.paused ? resume : pause}: ${names[selected.name] ?? selected.name}`}
          description={message(
            locale,
            "The change applies immediately to everyone.",
            "El cambio se aplica de inmediato a todas las personas.",
          )}
          confirmLabel={selected.paused ? resume : pause}
          pendingLabel={message(locale, "Saving…", "Guardando…")}
          icon={selected.paused ? <Play size={17} /> : <Pause size={17} />}
          onClose={() => setSelected(null)}
          onConfirm={async () => {
            await api(`/moderation/switches/${selected.name}`, {
              method: "PUT",
              body: JSON.stringify({ value: !selected.paused }),
            });
            await mutate();
            onChanged();
          }}
        />
      )}
    </section>
  );
}
