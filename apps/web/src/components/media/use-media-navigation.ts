"use client";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
export function useMediaNavigation(
  count: number,
  initialIndex: number,
  onChange?: (index: number) => void,
  autofocus = false,
) {
  const [requested, setRequested] = useState(initialIndex);
  const stage = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const index = Math.max(
    0,
    Math.min(
      Number.isFinite(requested) ? Math.trunc(requested) : 0,
      Math.max(0, count - 1),
    ),
  );
  function select(next: number) {
    const value = Math.max(0, Math.min(next, count - 1));
    setRequested(value);
    onChange?.(value);
  }
  useEffect(() => {
    if (!autofocus) return;
    const frame = requestAnimationFrame(() =>
      stage.current?.focus({ preventScroll: true }),
    );
    return () => cancelAnimationFrame(frame);
  }, [autofocus]);
  function keydown(e: KeyboardEvent<HTMLDivElement>) {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.defaultPrevented ||
      document.fullscreenElement
    )
      return;
    if (
      e.target instanceof Element &&
      e.target.closest(
        'input,textarea,select,[contenteditable="true"],[role="slider"],.video-player,details',
      )
    )
      return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      e.stopPropagation();
      select(index + (e.key === "ArrowLeft" ? -1 : 1));
    }
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (
      e.pointerType === "mouse" ||
      (e.target instanceof Element &&
        e.target.closest("button,a,input,details,.video-player"))
    )
      return;
    pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    const start = pointer.current;
    pointer.current = null;
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.4)
      select(index + (dx < 0 ? 1 : -1));
  }
  return {
    index,
    select,
    stage,
    keydown,
    down,
    up,
    cancel: () => {
      pointer.current = null;
    },
  };
}
