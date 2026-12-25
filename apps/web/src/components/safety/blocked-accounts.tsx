"use client";
import { useState } from "react";
import useSWR from "swr";
import { Ban } from "lucide-react";
import { api, type Locale } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { formatMessage, message } from "@/lib/i18n/messages";
type Blocked = { id: string; username: string; blockedAt: string };
export function BlockedAccounts({
  accountId,
  locale,
}: {
  accountId: string;
  locale: Locale;
}) {
  const { data, error, mutate } = useSWR(
    ["blocked-accounts", accountId],
    () => api<Blocked[]>("/me/blocks"),
    { shouldRetryOnError: false },
  );
  const [busy, setBusy] = useState(""),
    [failure, setFailure] = useState("");
  async function unblock(account: Blocked) {
    if (busy) return;
    setBusy(account.id);
    setFailure("");
    try {
      await api(`/relationships/${account.id}/block`, {
        method: "PUT",
        body: JSON.stringify({ value: false }),
      });
      await mutate();
    } catch (e) {
      setFailure(errorText(e, locale));
    } finally {
      setBusy("");
    }
  }
  return (
    <div className="settings-option">
      <div className="settings-option-heading">
        <Ban size={19} aria-hidden="true" />
        <h3>{message(locale, "Blocked accounts", "Cuentas bloqueadas")}</h3>
      </div>
      {error ? (
        <>
          <p className="form-error" role="alert">
            {errorText(error, locale)}
          </p>
          <button
            className="button button-outline"
            onClick={() => void mutate().catch(() => {})}
          >
            {copy(locale).retry}
          </button>
        </>
      ) : !data ? (
        <p role="status">{copy(locale).loading}…</p>
      ) : !data.length ? (
        <p>
          {message(
            locale,
            "You have not blocked anyone.",
            "No has bloqueado a nadie.",
          )}
        </p>
      ) : (
        <ul className="blocked-list">
          {data.map((account) => (
            <li key={account.id}>
              <strong>@{account.username}</strong>
              <button
                className="button button-outline button-small"
                disabled={!!busy}
                aria-label={formatMessage(
                  locale,
                  "Unblock @{0}",
                  "Desbloquear a @{0}",
                  [account.username],
                )}
                onClick={() => void unblock(account)}
              >
                {message(locale, "Unblock", "Desbloquear")}
              </button>
            </li>
          ))}
        </ul>
      )}
      {failure && (
        <p className="form-error" role="alert">
          {failure}
        </p>
      )}
    </div>
  );
}
