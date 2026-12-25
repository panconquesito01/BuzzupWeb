"use client";
import { createContext, useContext, useMemo, useRef } from "react";
import { functionalAllowed } from "@/lib/cookie-preferences";
type Storage = {
  read: (key: string) => string | null;
  write: (key: string, value: string) => void;
  remove: (key: string) => void;
  list: (accountId: string) => string[];
};
const Context = createContext<Storage | null>(null);
export function DraftStorageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const memory = useRef<Record<string, string>>({});
  const store = useMemo<Storage>(
    () => ({
      read: (key) => {
        if (memory.current[key] !== undefined) return memory.current[key];
        try {
          return functionalAllowed() ? localStorage.getItem(key) : null;
        } catch {
          return null;
        }
      },
      write: (key, value) => {
        memory.current[key] = value;
        try {
          if (functionalAllowed()) localStorage.setItem(key, value);
        } catch {}
      },
      remove: (key) => {
        delete memory.current[key];
        try {
          localStorage.removeItem(key);
        } catch {}
      },
      list: (accountId) => {
        const keys = Object.keys(memory.current);
        try {
          keys.push(...Object.keys(localStorage));
        } catch {}
        return [...new Set(keys)].filter(
          (key) => key.startsWith("buzzup:draft:") && key.includes(accountId),
        );
      },
    }),
    [],
  );
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function useDraftStorage() {
  const store = useContext(Context);
  if (!store) throw new Error("Draft storage provider missing");
  return store;
}
