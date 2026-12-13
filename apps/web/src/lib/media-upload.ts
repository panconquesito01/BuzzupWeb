import { api, type Media } from "./api";
export type UploadPurpose = "Post" | "Comment" | "Avatar" | "Cover";
export function uploadMedia(
  file: Blob,
  purpose: UploadPurpose,
  signal: AbortSignal,
  alt = "",
  name?: string,
) {
  const data = new FormData();
  data.set(
    "file",
    file,
    name ?? (file instanceof File ? file.name : "edited-photo.webp"),
  );
  data.set("purpose", purpose);
  data.set("alt", alt);
  return api<Media>("/media/uploads", { method: "POST", body: data, signal });
}
