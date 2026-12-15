"use client";
import { useRef, useState } from "react";
import { useSWRConfig } from "swr";
import { Bell, Check } from "lucide-react";
import { api, type Account, type Locale } from "@/lib/api";
import { message } from "@/lib/i18n/messages";
import { copy, errorText } from "@/lib/copy";
import { signalActivity } from "@/components/notifications/activity";
export function SettingsNotifications({
  me,
  locale,
}: {
  me: Account;
  locale: Locale;
}) {
  const lock = useRef(false);
  const { mutate } = useSWRConfig();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  async function change(value: boolean) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await api("/me/notifications/preferences", {
        method: "PUT",
        body: JSON.stringify({ value }),
      });
      await mutate(
        "account",
        { ...me, inAppNotifications: value },
        { revalidate: false },
      );
      signalActivity(me.id);
      setSaved(true);
    } catch (e) {
      setError(errorText(e, locale));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="settings-panel-body">
      <div className="settings-explanation">
        <Bell size={22} aria-hidden="true" />
        <p>
          {message(
            locale,
            "Likes, comments, replies, reposts and new followers appear in the notification bell.",
            "Los likes, comentarios, respuestas, republicaciones y nuevos seguidores aparecen en la campana de notificaciones.",
          )}
        </p>
      </div>
      <div className="settings-option">
        <label className="settings-toggle-row">
          <span>
            <strong>
              {message(
                locale,
                "Activity notifications",
                "Notificaciones de actividad",
              )}
            </strong>
            <small>
              {message(
                locale,
                "Receive new activity alerts inside BuzzUp. Your existing history stays available.",
                "Recibe nuevos avisos de actividad dentro de BuzzUp. Tu historial anterior sigue disponible.",
              )}
            </small>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={me.inAppNotifications ?? true}
            disabled={busy}
            onChange={(e) => void change(e.target.checked)}
          />
          <span className="settings-switch" aria-hidden="true" />
        </label>
        <p className="settings-save-hint">
          {message(
            locale,
            "This change is saved automatically.",
            "Este cambio se guarda automáticamente.",
          )}
        </p>
        {busy && (
          <p role="status">{message(locale, "Saving…", "Guardando…")}</p>
        )}
        {saved && (
          <p className="settings-feedback" role="status">
            <Check size={16} aria-hidden="true" />
            {copy(locale).updated}
          </p>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
