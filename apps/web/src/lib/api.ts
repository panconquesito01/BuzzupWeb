export type { Locale } from "./i18n/locales";
export type Account = {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  email: string;
  bio: string;
  showRealName: boolean;
  avatarUrl: string | null;
  coverUrl: string | null;
  needsAgreements: boolean;
  details?: import("./profile").ProfileDetails;
  revision?: number;
  updatedAt?: string | null;
  lastLoginAt?: string | null;
  emailVerified?: boolean;
  inAppNotifications?: boolean;
  emailNotifications?: boolean;
  status?: string;
  role?: string;
};
export type Profile = {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  accent: string;
  followers: number;
  following: number;
  posts: number;
  isFollowing: boolean;
  avatarUrl: string | null;
  coverUrl: string | null;
  joinedAt: string | null;
  details?: import("./profile").PublicProfileDetails;
};
export type Post = {
  id: string;
  authorId: string;
  username: string;
  displayName: string;
  accent: string;
  body: string;
  topic: string;
  audience: "Public" | "Followers";
  createdAt: string;
  likes: number;
  replies: number;
  isLiked: boolean;
  isSaved: boolean;
  isFollowing: boolean;
  isSample: boolean;
  illustration: string | null;
  media: Media[];
  allowDownloads: boolean;
  isReel: boolean;
  reposts: number;
  isReposted: boolean;
  gifId?: string | null;
  title?: string;
  revision?: number;
  updatedAt?: string | null;
  profileChange?: "" | "avatar" | "cover";
  avatarUrl: string | null;
};
export type Reply = {
  id: string;
  username: string;
  displayName: string;
  accent: string;
  body: string;
  createdAt: string;
};
export type Media = {
  id: string;
  kind: "image" | "video" | "gif";
  url: string;
  posterUrl: string | null;
  width: number;
  height: number;
  duration: number;
  alt: string;
};
export type Comment = {
  id: string;
  authorId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  body: string;
  createdAt: string;
  editedAt: string | null;
  parentId: string | null;
  depth: number;
  revision: number;
  removed: boolean;
  likes: number;
  isLiked: boolean;
  media: Media[];
  allowDownloads: boolean;
  gifId: string | null;
};
export type CommentPage = { items: Comment[]; nextCursor: string | null };
export type PeoplePage = { items: Profile[]; nextOffset: number | null };
export type FeedPage = { items: Post[]; nextCursor: string | null };
export class ApiError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code);
  }
}
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(init.body instanceof FormData
      ? {}
      : { "Content-Type": "application/json" }),
    ...(init.headers as Record<string, string>),
  };
  const timeout = AbortSignal.timeout(
    init.body instanceof FormData ? 150000 : 20000,
  );
  const signal = init.signal
    ? AbortSignal.any([init.signal, timeout])
    : timeout;
  let response: Response;
  try {
    if (init.method && !["GET", "HEAD"].includes(init.method)) {
      const csrf = await fetch("/api/v1/security/csrf", {
        credentials: "same-origin",
        cache: "no-store",
        signal,
      });
      if (!csrf.ok) throw new ApiError("service_unavailable", csrf.status);
      headers["X-CSRF-TOKEN"] = (await csrf.json()).token;
    }
    response = await fetch("/api/v1" + path, {
      ...init,
      headers,
      cache: "no-store",
      credentials: "same-origin",
      signal,
    });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("service_unavailable", 0);
  }
  if (!response.ok) {
    let code =
      response.status === 401
        ? "session_required"
        : response.status === 413
          ? "media_too_large"
          : response.status === 429
            ? "rate_limited"
            : "service_unavailable";
    try {
      code = (await response.json()).code ?? code;
    } catch {}
    throw new ApiError(code, response.status);
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
export async function currentAccount() {
  try {
    return await api<Account>("/me");
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null;
    throw e;
  }
}
