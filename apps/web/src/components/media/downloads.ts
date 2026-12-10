import type { Media } from "@/lib/api";
export async function downloadFile(media: Media) {
  const response = await fetch(media.url + "?download=true", {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!response.ok) throw new Error("download_unavailable");
  const url = URL.createObjectURL(await response.blob()),
    link = document.createElement("a");
  link.href = url;
  link.download = `buzzup-${media.id}.${media.kind === "image" ? "webp" : "mp4"}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
