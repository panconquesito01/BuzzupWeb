import { api, type Locale } from "@/lib/api";
import { message } from "@/lib/i18n/messages";
export type Activity = {
  id: string;
  kind: string;
  actorId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  postId: string | null;
  commentId: string | null;
  createdAt: string;
  isRead: boolean;
};
export type ActivityPage = {
  items: Activity[];
  nextCursor: string | null;
  unreadCount: number;
  enabled: boolean;
};
export const activityPage = (unreadOnly = false, cursor = "") =>
  api<ActivityPage>(
    `/me/notifications?${new URLSearchParams({ unreadOnly: String(unreadOnly), ...(cursor ? { cursor } : {}) })}`,
  );
export function activityText(kind: string, locale: Locale) {
  switch (kind) {
    case "Follow":
      return message(locale, "started following you.", "empezó a seguirte.");
    case "PostLike":
      return message(
        locale,
        "liked your post.",
        "indicó que le gusta tu publicación.",
      );
    case "Comment":
      return message(
        locale,
        "commented on your post.",
        "comentó tu publicación.",
      );
    case "Reply":
      return message(
        locale,
        "replied to your comment.",
        "respondió a tu comentario.",
      );
    case "CommentLike":
      return message(
        locale,
        "liked your comment.",
        "indicó que le gusta tu comentario.",
      );
    case "Repost":
      return message(
        locale,
        "reposted your post.",
        "republicó tu publicación.",
      );
    default:
      return message(
        locale,
        "interacted with your account.",
        "interactuó con tu cuenta.",
      );
  }
}
export function dispatchActivity(accountId: string) {
  window.dispatchEvent(
    new CustomEvent("buzzup-activity", { detail: { accountId } }),
  );
}
export function signalActivity(accountId: string) {
  dispatchActivity(accountId);
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel("buzzup-activity");
    channel.postMessage({ accountId });
    channel.close();
  }
}
