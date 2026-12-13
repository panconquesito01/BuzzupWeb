import type { Post } from "./api";
// Editing content must not freeze live interaction counts in a local override.
export function postEditPatch(post: Post): Partial<Post> {
  const {
    title,
    body,
    topic,
    audience,
    media,
    gifId,
    allowDownloads,
    isReel,
    revision,
    updatedAt,
  } = post;
  return {
    title,
    body,
    topic,
    audience,
    media,
    gifId,
    allowDownloads,
    isReel,
    revision,
    updatedAt,
  };
}
