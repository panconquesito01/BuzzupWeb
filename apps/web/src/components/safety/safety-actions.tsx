"use client";
import { useState } from "react";
import { Ban, Flag } from "lucide-react";
import { api, type Locale } from "@/lib/api";
import { formatMessage, message } from "@/lib/i18n/messages";
import { ConfirmActionDialog } from "@/components/controls/confirm-action-dialog";
import { ReportDialog, type ReportTarget } from "./report-dialog";
/** Report and block buttons for the options menu of someone else's content. */
export function SafetyActions({
  target,
  author,
  locale,
  onSelect,
}: {
  target: ReportTarget;
  author: { id: string; username: string };
  locale: Locale;
  onSelect?: () => void;
}) {
  const [open, setOpen] = useState<"report" | "block" | null>(null);
  function select(next: "report" | "block") {
    onSelect?.();
    setOpen(next);
  }
  return (
    <>
      <button type="button" onClick={() => select("report")}>
        <Flag size={17} />
        {message(locale, "Report", "Denunciar")}
      </button>
      <button type="button" onClick={() => select("block")}>
        <Ban size={17} />
        {formatMessage(locale, "Block @{0}", "Bloquear a @{0}", [
          author.username,
        ])}
      </button>
      {open === "report" && (
        <ReportDialog
          target={target}
          locale={locale}
          onClose={() => setOpen(null)}
        />
      )}
      {open === "block" && (
        <ConfirmActionDialog
          locale={locale}
          title={formatMessage(locale, "Block @{0}?", "¿Bloquear a @{0}?", [
            author.username,
          ])}
          description={message(
            locale,
            "You will stop seeing each other's profile, posts and comments, and you will no longer follow each other. You can undo it in Settings → Privacy.",
            "Dejarán de ver el perfil, las publicaciones y los comentarios del otro, y dejarán de seguirse. Puedes deshacerlo en Configuración → Privacidad.",
          )}
          confirmLabel={message(locale, "Block", "Bloquear")}
          pendingLabel={message(locale, "Blocking…", "Bloqueando…")}
          icon={<Ban size={17} />}
          onClose={() => setOpen(null)}
          onConfirm={async () => {
            await api(`/relationships/${author.id}/block`, {
              method: "PUT",
              body: JSON.stringify({ value: true }),
            });
            // A full load is the reliable way to drop their content from every open list.
            window.location.reload();
          }}
        />
      )}
    </>
  );
}
