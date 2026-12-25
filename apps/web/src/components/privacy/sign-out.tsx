"use client";
import { createContext, useCallback, useContext, useState } from "react";
import { api } from "@/lib/api";
import { copy } from "@/lib/copy";
import { message } from "@/lib/i18n/messages";
import { Sheet } from "@/components/ui";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { useDraftStorage } from "./draft-storage";
const Context = createContext<((accountId: string) => Promise<boolean>) | null>(
  null,
);
/** Signs out and, when this device keeps drafts, asks what to do with them. */
export function SignOutProvider({ children }: { children: React.ReactNode }) {
  const { locale } = useSitePreferences(),
    drafts = useDraftStorage();
  const [answer, setAnswer] = useState<{
    resolve: (value: "keep" | "delete" | "cancel") => void;
  } | null>(null);
  const signOut = useCallback(
    async (accountId: string) => {
      const saved = drafts.list(accountId);
      const choice = saved.length
        ? await new Promise<"keep" | "delete" | "cancel">((resolve) =>
            setAnswer({ resolve }),
          )
        : "keep";
      setAnswer(null);
      if (choice === "cancel") return false;
      await api("/auth/logout", { method: "POST" });
      if (choice === "delete") saved.forEach(drafts.remove);
      return true;
    },
    [drafts],
  );
  return (
    <Context.Provider value={signOut}>
      {children}
      {answer && (
        <Sheet
          open
          layer={2}
          role="alertdialog"
          onOpenChange={(open) => {
            if (!open) answer.resolve("cancel");
          }}
          title={message(
            locale,
            "You have unpublished drafts",
            "Tienes borradores sin publicar",
          )}
          description={message(
            locale,
            "They are saved only in this browser. Delete them if other people use this device.",
            "Están guardados solo en este navegador. Elimínalos si otras personas usan este equipo.",
          )}
          closeLabel={copy(locale).close}
        >
          <div className="confirmation-actions">
            <button
              className="button button-outline"
              onClick={() => answer.resolve("keep")}
            >
              {message(
                locale,
                "Keep drafts and sign out",
                "Conservar borradores y salir",
              )}
            </button>
            <button
              className="button button-danger"
              onClick={() => answer.resolve("delete")}
            >
              {message(
                locale,
                "Delete drafts and sign out",
                "Eliminar borradores y salir",
              )}
            </button>
          </div>
        </Sheet>
      )}
    </Context.Provider>
  );
}
/** Resolves to false when the person decides to stay signed in. */
export function useSignOut() {
  const signOut = useContext(Context);
  if (!signOut) throw new Error("Sign out provider missing");
  return signOut;
}
