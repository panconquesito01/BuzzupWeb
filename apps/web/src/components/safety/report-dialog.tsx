"use client";
import { useId, useRef, useState, type FormEvent } from "react";
import { api, type Locale } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { message } from "@/lib/i18n/messages";
import { Sheet } from "@/components/ui";
import { SelectField } from "@/components/controls/select-field";
import { reportReasons } from "./report-reasons";
export type ReportTarget = {
  kind: "Post" | "Comment" | "Profile";
  id: string;
};
export function ReportDialog({
  target,
  locale,
  onClose,
}: {
  target: ReportTarget;
  locale: Locale;
  onClose: () => void;
}) {
  const [reason, setReason] = useState(""),
    [details, setDetails] = useState(""),
    [busy, setBusy] = useState(false),
    [sent, setSent] = useState(false),
    [error, setError] = useState("");
  const lock = useRef(false),
    id = useId();
  async function submit(event: FormEvent) {
    event.preventDefault();
    // React events cross portals: keep this one out of the surrounding form.
    event.stopPropagation();
    if (lock.current || !reason) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await api("/reports", {
        method: "POST",
        body: JSON.stringify({
          targetKind: target.kind,
          targetId: target.id,
          reason,
          details,
        }),
      });
      setSent(true);
    } catch (e) {
      setError(errorText(e, locale));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <Sheet
      open
      layer={2}
      closeDisabled={busy}
      onOpenChange={(open) => {
        if (!open && !lock.current) onClose();
      }}
      title={
        sent
          ? message(locale, "Report saved", "Denuncia guardada")
          : message(locale, "Report", "Denunciar")
      }
      description={
        sent
          ? message(
              locale,
              "It is now in the review queue. The author does not see who reported it.",
              "Ya está en la lista de revisión. El autor no verá quién la envió.",
            )
          : message(
              locale,
              "Tell us what is wrong. In an emergency, contact your local authorities first.",
              "Cuéntanos qué ocurre. En una emergencia, contacta primero con las autoridades de tu país.",
            )
      }
      closeLabel={copy(locale).close}
    >
      {sent ? (
        <div className="confirmation-actions">
          <button className="button button-ink" onClick={onClose}>
            {copy(locale).close}
          </button>
        </div>
      ) : (
        <form className="form-stack" onSubmit={submit}>
          <div className="form-stack">
            <span id={`${id}-reason`}>
              {message(locale, "Reason", "Motivo")}
            </span>
            <SelectField
              value={reason}
              onValueChange={setReason}
              disabled={busy}
              required
              aria-labelledby={`${id}-reason`}
            >
              {Object.entries(reportReasons(locale)).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </SelectField>
          </div>
          <label>
            {message(locale, "Details (optional)", "Detalles (opcional)")}
            <textarea
              rows={4}
              maxLength={1000}
              value={details}
              disabled={busy}
              onChange={(e) => setDetails(e.target.value)}
            />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="button button-ink" disabled={busy || !reason}>
            {busy
              ? message(locale, "Sending…", "Enviando…")
              : message(locale, "Send report", "Enviar denuncia")}
          </button>
        </form>
      )}
    </Sheet>
  );
}
