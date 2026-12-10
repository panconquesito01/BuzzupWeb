"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { savePreference } from "@/lib/cookie-preferences";
type PlaybackPreferences = {
  muted: boolean;
  setMuted: (value: boolean) => void;
};
const Context = createContext<PlaybackPreferences | null>(null);
export function PlaybackPreferencesProvider({
  initialMuted,
  children,
}: {
  initialMuted: boolean;
  children: React.ReactNode;
}) {
  const [muted, setMuted] = useState(initialMuted);
  useEffect(() => {
    const remember = () => savePreference("buzzup-sound", muted ? "off" : "on");
    remember();
    window.addEventListener("buzzup-cookie-choice", remember);
    return () => window.removeEventListener("buzzup-cookie-choice", remember);
  }, [muted]);
  return (
    <Context.Provider value={{ muted, setMuted }}>{children}</Context.Provider>
  );
}
export function usePlaybackPreferences() {
  const value = useContext(Context);
  if (!value) throw new Error("PlaybackPreferences provider missing");
  return value;
}
