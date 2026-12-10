"use client";
import { useCallback, useEffect, useRef, useState } from "react";
/** Reveal transient controls without hiding focused or dragged controls. */
export function useVideoControls(playing: boolean, enabled: boolean) {
  const [active, setActive] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focused = useRef(false),
    dragging = useRef(false);
  const clear = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const schedule = useCallback(() => {
    clear();
    if (enabled && playing && !focused.current && !dragging.current)
      timer.current = setTimeout(() => setActive(false), 1800);
  }, [clear, enabled, playing]);
  const reveal = useCallback(() => {
    if (!enabled) return;
    setActive(true);
    schedule();
  }, [enabled, schedule]);
  const release = useCallback(() => {
    dragging.current = false;
    schedule();
  }, [schedule]);
  useEffect(() => {
    schedule();
    if (enabled) {
      window.addEventListener("pointerup", release);
      window.addEventListener("pointercancel", release);
    }
    return () => {
      clear();
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [schedule, clear, enabled, release]);
  return {
    visible: !playing || active,
    reveal,
    focus: () => {
      focused.current = true;
      reveal();
    },
    blur: () => {
      focused.current = false;
      schedule();
    },
    drag: () => {
      focused.current = false;
      dragging.current = true;
      reveal();
    },
    release,
  };
}
