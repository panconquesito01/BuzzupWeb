"use client";

function players() {
  return [
    ...document.querySelectorAll<HTMLVideoElement>("video[data-media-id]"),
  ];
}
export function playbackAllowed(video: HTMLVideoElement) {
  const modal = [
    ...document.querySelectorAll<HTMLElement>(
      '[data-media-modal][data-state="open"]',
    ),
  ].at(-1);
  return !modal || modal.contains(video);
}
export function claimPlayback(current: HTMLVideoElement) {
  if (!playbackAllowed(current)) {
    current.pause();
    return false;
  }
  for (const other of players()) {
    if (other === current) continue;
    if (
      other.dataset.mediaId === current.dataset.mediaId ||
      (current.dataset.mediaKind !== "gif" && other.dataset.mediaKind !== "gif")
    )
      other.pause();
  }
  return true;
}

/** Transfer a playing preview into its dialog, without ever resuming an obscured player. */
export function enterMediaDialog(dialog: HTMLElement): () => void {
  const outside = players().filter((video) => !dialog.contains(video));
  const active =
    outside.find(
      (video) => !video.paused && video.dataset.mediaKind !== "gif",
    ) ?? outside.find((video) => !video.paused);
  const time = active?.currentTime ?? 0;
  for (const video of outside) video.pause();
  const target = active
    ? [
        ...dialog.querySelectorAll<HTMLVideoElement>("video[data-media-id]"),
      ].find((video) => video.dataset.mediaId === active.dataset.mediaId)
    : undefined;
  if (!active || !target)
    return () => {
      for (const video of dialog.querySelectorAll<HTMLVideoElement>("video"))
        video.pause();
    };
  const transfer = () => {
    if (
      !target.isConnected ||
      !dialog.isConnected ||
      dialog.dataset.state !== "open" ||
      !playbackAllowed(target)
    )
      return;
    if (Number.isFinite(time)) target.currentTime = time;
    target.muted = active.muted;
    target.volume = active.volume;
    void target.play().catch(() => {});
  };
  if (target.readyState >= 1) transfer();
  else target.addEventListener("loadedmetadata", transfer, { once: true });
  return () => {
    target.removeEventListener("loadedmetadata", transfer);
    target.pause();
    if (active.isConnected && Number.isFinite(target.currentTime))
      active.currentTime = target.currentTime;
    for (const video of dialog.querySelectorAll<HTMLVideoElement>("video"))
      video.pause();
  };
}
