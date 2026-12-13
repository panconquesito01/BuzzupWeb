"use client";
import { createContext, useContext } from "react";
import type { Media } from "@/lib/api";
export type CommentMediaSelection = {
  commentId: string;
  media: Media[];
  gifId: string | null;
  index: number;
  allowDownloads: boolean;
};
export const MediaViewerContext = createContext<
  ((selection: CommentMediaSelection) => void) | null
>(null);
export function useMediaViewer() {
  return useContext(MediaViewerContext);
}
