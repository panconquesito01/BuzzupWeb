"use client";
import { useRef, useState, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import type { Locale } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { Sheet } from "@/components/ui";

export function ConfirmActionDialog({
  locale,
  title,
  description,
  confirmLabel,
  pendingLabel,
  onConfirm,
  onClose,
  icon,
  children,
}: {
  locale: Locale;
  title: string;
  description: string;
  confirmLabel: string;
  pendingLabel: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const lock = useRef(false);
  function close() {
    if (!lock.current) onClose();
  }
  async function submit() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await onConfirm();
      onClose();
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
      role="alertdialog"
      layer={2}
      closeDisabled={busy}
      onOpenChange={(open) => {
        if (!open) close();
      }}
      title={title}
      description={description}
      closeLabel={copy(locale).close}
    >
      {children}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="confirmation-actions">
        <button
          type="button"
          className="button button-outline"
          disabled={busy}
          onClick={close}
        >
          {copy(locale).cancel}
        </button>
        <button
          type="button"
          className="button button-danger"
          disabled={busy}
          aria-busy={busy}
          onClick={() => void submit()}
        >
          {icon ?? <Trash2 size={17} />}
          {busy ? pendingLabel : confirmLabel}
        </button>
      </div>
    </Sheet>
  );
}
