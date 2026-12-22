"use client";
import * as Dialog from "@radix-ui/react-dialog";
import Link from "@/components/navigation/localized-link";
import Image from "next/image";
import { enterMediaDialog } from "./media/playback-coordinator";
import { MotionImage } from "./media/motion-image";
import { X } from "lucide-react";
import { useRef, useLayoutEffect, useCallback } from "react";
export function Avatar({
  name,
  size = "normal",
  src,
}: {
  name: string;
  src?: string | null;
  size?: "small" | "normal" | "large";
}) {
  const palettes = ["rose", "ocean", "sage", "peach"];
  const tone =
    palettes[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 4];
  return (
    <span className={`avatar ${tone} ${size}`} aria-hidden="true">
      {src ? (
        <MotionImage src={src} alt="" width={80} height={80} />
      ) : (
        name.slice(0, 2).toUpperCase()
      )}
    </span>
  );
}
export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="BuzzUp">
      <Image
        className="brand-mark"
        src="/brand/buzzup-symbol.svg"
        width="40"
        height="40"
        alt=""
      />
      <span>
        Buzz<span className="brand-up">Up</span>
      </span>
    </Link>
  );
}

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  closeLabel,
  children,
  wide = false,
  layout = "default",
  onClosed,
  layer = 0,
  role = "dialog",
  closeDisabled = false,
}: {
  wide?: boolean;
  layout?:
    "default" | "media" | "profile" | "compose" | "photo" | "notifications";
  onClosed?: () => void;
  layer?: 0 | 1 | 2;
  role?: "dialog" | "alertdialog";
  closeDisabled?: boolean;
  open: boolean;
  onOpenChange: (value: boolean) => void;
  title: string;
  description: string;
  closeLabel: string;
  children: React.ReactNode;
}) {
  const content = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const previous = useRef({ open, title });
  const releasePlayback = useRef<(() => void) | null>(null);
  const focusContent = useCallback(() => {
    if (content.current) content.current.scrollTop = 0;
    const candidates = [
      ...(content.current?.querySelectorAll<HTMLElement>(
        "textarea:not([disabled]), input:not([type=file]):not([type=hidden]):not([disabled]), select:not([disabled]), button:not(.dialog-close):not([disabled])",
      ) ?? []),
    ];
    const visible = candidates.filter(
      (element) =>
        element.getClientRects().length > 0 &&
        getComputedStyle(element).visibility !== "hidden",
    );
    const target =
      (layout === "media"
        ? visible.find((element) =>
            element.matches(".comment-composer textarea"),
          )
        : null) ?? visible[0];
    (target ?? content.current)?.focus({ preventScroll: true });
  }, [layout]);
  useLayoutEffect(() => {
    if (open && previous.current.open && previous.current.title !== title)
      focusContent();
    previous.current = { open, title };
  }, [open, title, focusContent]);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay
          ref={overlay}
          className="dialog-overlay"
          style={layer ? { zIndex: 40 + layer * 20 } : undefined}
        />
        <Dialog.Content
          role={role}
          ref={content}
          style={layer ? { zIndex: 41 + layer * 20 } : undefined}
          data-media-modal
          className={`dialog-content ${wide ? "dialog-wide" : ""} ${layout === "media" ? "dialog-media" : layout === "profile" ? "dialog-profile" : layout === "compose" ? "dialog-compose" : layout === "photo" ? "dialog-photo" : layout === "notifications" ? "dialog-notifications" : ""}`}
          onEscapeKeyDown={(event) => {
            if (
              content.current?.querySelector(
                ".share-menu[open], .post-menu[open], .comment-more[open]",
              )
            )
              event.preventDefault();
          }}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            releasePlayback.current?.();
            if (content.current)
              releasePlayback.current = enterMediaDialog(content.current);
            returnFocus.current =
              document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
            const instant =
              document.documentElement.dataset.input === "keyboard";
            content.current?.setAttribute("data-instant", String(instant));
            overlay.current?.setAttribute("data-instant", String(instant));
            focusContent();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            releasePlayback.current?.();
            releasePlayback.current = null;
            const target = returnFocus.current?.isConnected
              ? returnFocus.current
              : document.getElementById("main");
            if (
              target &&
              !target.hasAttribute("tabindex") &&
              target.tagName === "MAIN"
            )
              target.tabIndex = -1;
            target?.focus({ preventScroll: true });
            onClosed?.();
          }}
        >
          <Dialog.Close
            disabled={closeDisabled}
            className="icon-button dialog-close"
            aria-label={closeLabel}
          >
            <X size={20} />
          </Dialog.Close>
          <Dialog.Title
            className={layout === "media" ? "sr-only" : "dialog-title"}
          >
            {title}
          </Dialog.Title>
          <Dialog.Description
            className={layout === "media" ? "sr-only" : "dialog-description"}
          >
            {description}
          </Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
