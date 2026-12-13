"use client";
import { useEffect, useRef, type RefObject } from "react";
const interactive =
  "input, textarea, select, [contenteditable]:not([contenteditable=false]), [role=slider], [role=combobox], [role=menu], details[open]";
function overlayOpen() {
  return !!document.querySelector(
    '[role="dialog"], [role="alertdialog"], [role="listbox"], details[open], .cookie-panel',
  );
}
/** One wheel gesture changes one reel; scrolling a conversation never changes its post. */
export function useReelNavigation({
  workspace,
  next,
  previous,
  enabled,
}: {
  workspace: RefObject<HTMLDivElement | null>;
  next: () => void;
  previous: () => void;
  enabled: boolean;
}) {
  const gesture = useRef({ delta: 0, lastAt: 0, consumed: false });
  useEffect(() => {
    if (!enabled) return;
    function keys(event: KeyboardEvent) {
      if (
        !workspace.current?.getClientRects().length ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey ||
        !["ArrowDown", "ArrowUp"].includes(event.key) ||
        document.fullscreenElement ||
        overlayOpen() ||
        (event.target instanceof Element && event.target.closest(interactive))
      )
        return;
      event.preventDefault();
      if (event.repeat) return;
      if (event.key === "ArrowDown") next();
      else previous();
    }
    function wheel(event: WheelEvent) {
      if (
        !workspace.current?.getClientRects().length ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey ||
        document.fullscreenElement ||
        overlayOpen() ||
        !(event.target instanceof Element) ||
        !!event.target.closest(
          ".conversation-discussion, .topbar, .sidebar, .mobile-navigation",
        ) ||
        event.target.closest(interactive) ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX)
      )
        return;
      event.preventDefault();
      const now = performance.now(),
        state = gesture.current;
      if (now - state.lastAt > 180) {
        state.delta = 0;
        state.consumed = false;
      }
      state.lastAt = now;
      if (state.consumed) return;
      const delta =
        event.deltaY *
        (event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? window.innerHeight
            : 1);
      if (state.delta && Math.sign(state.delta) !== Math.sign(delta))
        state.delta = 0;
      state.delta += delta;
      if (Math.abs(state.delta) < 48) return;
      state.consumed = true;
      if (state.delta > 0) next();
      else previous();
    }

    document.addEventListener("keydown", keys);
    document.addEventListener("wheel", wheel, { passive: false });
    return () => {
      document.removeEventListener("keydown", keys);
      document.removeEventListener("wheel", wheel);
    };
  }, [enabled, next, previous, workspace]);
}
