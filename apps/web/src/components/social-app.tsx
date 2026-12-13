"use client";
import { navigationHref } from "@/lib/i18n/navigation";
import { message } from "@/lib/i18n/messages";

import { useRouter } from "@/components/navigation/use-localized-router";
import { PrimaryNavigation } from "./navigation/primary-navigation";
import { LanguageSelector } from "@/components/navigation/language-selector";
import { useSitePreferences } from "./navigation/site-preferences";
import { useEffect, useState, type CSSProperties } from "react";
import useSWR, { useSWRConfig } from "swr";
import useSWRInfinite from "swr/infinite";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Compass,
  Feather,
  Moon,
  Plus,
  Search,
  ShieldCheck,
  Sun,
  Users,
  Wind,
  X,
  LayoutList,
  Rows3,
  RotateCw,
  ArrowUp,
  MessageCircle,
} from "lucide-react";
import Link from "@/components/navigation/localized-link";
import Image from "next/image";
import {
  api,
  currentAccount,
  type FeedPage,
  type Locale,
  type Profile,
  type Post,
} from "@/lib/api";
import { useActionLocks } from "@/hooks/use-action-locks";
import { savePreference } from "@/lib/cookie-preferences";
import { CookieSettingsLink } from "./privacy/cookie-preferences";
import { AgreementReview } from "./legal/agreement-review";
import { copy, errorText } from "@/lib/copy";
import { PeopleResults } from "./discovery/people-results";
import { DiscoveryPanel } from "./discovery/discovery-panel";
import { Avatar, Brand, Sheet } from "./ui";
import { postEditPatch } from "@/lib/post-edits";
import { PostCard } from "./post-card";
import { AuthForm } from "./auth-form";
import { ComposeForm } from "./compose-form";
import { SettingsForm } from "./profile-settings";
import { Conversation } from "./conversation";
type Kind = "discover" | "following" | "saved";
type ScopedFeedPage = FeedPage & { viewer: string };
type Panel =
  | { type: "auth"; mode: "login" | "register" }
  | { type: "post"; id: string; mediaIndex?: number }
  | { type: "compose" | "settings" | "search" | "legal" };
export function SocialApp({
  initialPostId,
  initialDensity = "comfortable",
  initialKind = "discover",
  initialQuery = "",
}: {
  initialLocale: Locale;
  initialTheme: "light" | "dark";
  initialPostId?: string;
  initialDensity?: "comfortable" | "compact";
  initialKind?: Kind;
  initialQuery?: string;
}) {
  const { locale, theme, setTheme } = useSitePreferences();
  const t = copy(locale);
  const router = useRouter();
  function openOwnProfile() {
    if (accountLoading) {
      setToast(t.loading);
      return;
    }
    if (accountError) {
      setToast(errorText(accountError, locale));
      return;
    }
    if (me) router.push(`/u/${me.username}`);
    else setAuth("login");
  }
  const [kind, setKind] = useState<Kind>(initialKind);
  const [topic, setTopic] = useState("all");
  const [query, setQuery] = useState(initialQuery);
  const [debounced, setDebounced] = useState(initialQuery);
  const [dialog, setDialog] = useState<{ open: boolean; panel: Panel }>({
    open: !!initialPostId,
    panel: initialPostId
      ? { type: "post", id: initialPostId }
      : { type: "auth", mode: "login" },
  });
  const [returnToPost, setReturnToPost] = useState<{
    id: string;
    mediaIndex?: number;
  } | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [postId, setPostId] = useState<string | null>(initialPostId ?? null);
  const [toast, setToast] = useState("");
  const [density, setDensity] = useState<"comfortable" | "compact">(
    initialDensity,
  );
  const [patches, setPatches] = useState<Record<string, Partial<Post>>>({});
  const { acquire, release, keys: pendingKeys } = useActionLocks();
  const { mutate } = useSWRConfig();
  const {
    data: me,
    error: accountError,
    isLoading: accountLoading,
  } = useSWR("account", currentAccount, {
    shouldRetryOnError: false,
  });
  const identity = me?.id ?? "guest";
  const getKey = (page: number, previous: FeedPage | null) => {
    if (page && !previous?.nextCursor) return null;
    const params = new URLSearchParams({ kind, topic, query: debounced });
    if (previous?.nextCursor) params.set("cursor", previous.nextCursor);
    return [`/feed?${params}`, identity];
  };
  const {
    data: pages,
    error,
    isLoading,
    isValidating,
    size,
    setSize,
    mutate: refreshFeed,
  } = useSWRInfinite<ScopedFeedPage>(
    getKey,
    async ([path, viewer]: [string, string]) => ({
      ...(await api<FeedPage>(path)),
      viewer,
    }),
    {
      shouldRetryOnError: false,
      revalidateFirstPage: true,
      keepPreviousData: true,
    },
  );
  const { data: people, mutate: refreshPeople } = useSWR(
    ["/suggestions", identity],
    ([path]: [string, string]) => api<Profile[]>(path),
    { shouldRetryOnError: false },
  );
  const items = [
    ...new Map(
      (
        pages?.filter((p) => p.viewer === identity).flatMap((p) => p.items) ??
        []
      ).map((p) => [p.id, p]),
    ).values(),
  ]
    .map((p) => ({
      ...p,
      ...((p.revision ?? 0) >
      (patches[`${identity}:${p.id}`]?.revision ?? Number.MAX_SAFE_INTEGER)
        ? {}
        : patches[`${identity}:${p.id}`]),
    }))
    .filter((p) => kind !== "saved" || p.isSaved);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query), 300);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const handle = () => {
      const id = location.pathname.startsWith("/post/")
        ? location.pathname.split("/")[2]
        : null;
      setPostId(id);
      setReturnToPost(null);
      setDialog((current) => ({
        open: !!id,
        panel: id ? { type: "post", id } : current.panel,
      }));
    };
    window.addEventListener("popstate", handle);
    return () => window.removeEventListener("popstate", handle);
  }, []);

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    savePreference("buzzup-theme", next);
  }
  function requireAccount(action: () => void) {
    if (accountLoading) {
      setToast(t.loading);
      return;
    }
    if (accountError) {
      setToast(errorText(accountError, locale));
      return;
    }
    if (!me) {
      setAuth("login");
      return;
    }
    if (me.needsAgreements) {
      show({ type: "legal" });
      return;
    }
    action();
  }
  async function refresh() {
    await Promise.allSettled([
      refreshFeed(),
      refreshPeople(),
      mutate("account"),
    ]);
  }
  async function act(path: string, body: unknown, method = "PUT") {
    const key = `${identity}:${path}`;
    if (!acquire(key)) return;
    try {
      await api(path, {
        method,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (method === "DELETE") {
        const removed = path.split("/")[2];
        await refreshFeed(
          (current) =>
            current?.map((page) => ({
              ...page,
              items: page.items.filter((p) => p.id !== removed),
            })),
          { revalidate: false },
        );
      } else if (
        path.startsWith("/relationships/") &&
        typeof body === "object" &&
        body !== null &&
        "value" in body
      ) {
        const author = path.split("/")[2];
        const following = body.value === true;
        await refreshFeed(
          (current) =>
            current?.map((page) => ({
              ...page,
              items: page.items
                .map((p) =>
                  p.authorId === author ? { ...p, isFollowing: following } : p,
                )
                .filter((p) => kind !== "following" || p.isFollowing),
            })),
          { revalidate: false },
        );
        if (following)
          await refreshPeople(
            (current) => current?.filter((p) => p.id !== author),
            { revalidate: false },
          );
      }
      await Promise.allSettled([refreshFeed(), refreshPeople()]);
    } catch (e) {
      setToast(errorText(e, locale));
    } finally {
      release(key);
    }
  }
  async function togglePost(
    post: Post,
    field: "isLiked" | "isSaved" | "isReposted",
  ) {
    const scope = `${identity}:${post.id}`;
    const key = `${scope}:${field}`;
    if (!acquire(key)) return;
    const value = !post[field];
    const optimistic: Partial<Post> =
      field === "isLiked"
        ? {
            isLiked: value,
            likes: Math.max(0, post.likes + (value ? 1 : -1)),
          }
        : field === "isReposted"
          ? {
              isReposted: value,
              reposts: Math.max(0, (post.reposts ?? 0) + (value ? 1 : -1)),
            }
          : { isSaved: value };

    setPatches((current) => ({
      ...current,
      [scope]: { ...current[scope], ...optimistic },
    }));
    try {
      await api(
        `/posts/${post.id}/${field === "isLiked" ? "like" : field === "isReposted" ? "repost" : "saved"}`,
        {
          method: "PUT",
          body: JSON.stringify({ value }),
        },
      );
      let update: Partial<Post> = optimistic;
      try {
        const confirmed = await api<Post>(`/posts/${post.id}`);
        update =
          field === "isLiked"
            ? { isLiked: confirmed.isLiked, likes: confirmed.likes }
            : field === "isReposted"
              ? {
                  isReposted: confirmed.isReposted,
                  reposts: confirmed.reposts,
                }
              : { isSaved: confirmed.isSaved };
      } catch {
        /* The PUT was confirmed; a failed read must not undo that confirmed state. */
      }
      await refreshFeed(
        (current) =>
          current?.map((page) => ({
            ...page,
            items: page.items.map((p) =>
              p.id === post.id ? { ...p, ...update } : p,
            ),
          })),
        { revalidate: false },
      );
    } catch (e) {
      setToast(errorText(e, locale));
    } finally {
      setPatches((current) => {
        const next = { ...current[scope] };
        delete next[field];
        if (field === "isLiked") delete next.likes;
        if (field === "isReposted") delete next.reposts;
        return { ...current, [scope]: next };
      });
      release(key);
    }
  }
  function openPost(id: string, mediaIndex?: number) {
    if (postId === id && dialog.open && dialog.panel.type === "post") return;
    window.history.pushState(
      { buzzupPost: true },
      "",
      navigationHref(`/post/${id}`, locale),
    );
    setPostId(id);
    setDialog({ open: true, panel: { type: "post", id, mediaIndex } });
  }
  function closePost() {
    setPostId(null);
    setDialog((current) => ({ ...current, open: false }));
    if (window.history.state?.buzzupPost) window.history.back();
    else window.history.replaceState(null, "", navigationHref("/", locale));
  }
  function show(panel: Panel) {
    setDialog({ open: true, panel });
  }
  function setAuth(mode: "login" | "register") {
    if (dialog.open && dialog.panel.type === "post")
      setReturnToPost({
        id: dialog.panel.id,
        mediaIndex: dialog.panel.mediaIndex,
      });
    show({ type: "auth", mode });
  }
  function setCompose(open: boolean) {
    if (open) show({ type: "compose" });
    else dismiss();
  }
  function setSearchOpen(open: boolean) {
    if (open) show({ type: "search" });
    else dismiss();
  }
  function dismiss() {
    if (dialog.panel.type === "post") {
      closePost();
      return;
    }
    const id = returnToPost;
    setReturnToPost(null);
    if (id && dialog.panel.type === "auth") {
      show({ type: "post", ...id });
      return;
    }
    setDialog((current) => ({ ...current, open: false }));
  }
  function navigate(next: Kind) {
    if (next !== "discover" && !me) {
      requireAccount(() => {});
      return;
    }
    setKind(next);
    setTopic("all");
    setQuery("");
    setDebounced("");
  }
  const panel = dialog.panel;
  const panelTitle =
    panel.type === "auth"
      ? panel.mode === "register"
        ? t.registerTitle
        : t.accountTitle
      : panel.type === "compose"
        ? t.create
        : panel.type === "settings"
          ? t.profileSettings
          : panel.type === "search"
            ? t.search
            : t.conversation;
  const panelDescription =
    panel.type === "auth"
      ? panel.mode === "register"
        ? t.registerIntro
        : t.accountIntro
      : panel.type === "compose"
        ? t.statusGeneral
        : panel.type === "settings"
          ? t.privateNote
          : panel.type === "search"
            ? t.subheading
            : "BuzzUp";
  const navigation = [
    { key: "discover" as const, label: t.forYou, Icon: Compass },
    { key: "following" as const, label: t.following, Icon: Users },
    { key: "saved" as const, label: t.saved, Icon: Bookmark },
  ];
  const title =
    kind === "saved"
      ? t.saved
      : kind === "following"
        ? t.following
        : t.discover;

  return (
    <div className="app-shell" data-density={density}>
      <header className="topbar">
        <div className="topbar-inner">
          <Brand />
          <label className="search-box">
            <Search size={19} />
            <input
              aria-label={t.search}
              placeholder={t.search}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setKind("discover");
              }}
            />
            {query && (
              <button
                className="icon-button"
                onClick={() => setQuery("")}
                aria-label={t.close}
              >
                <X size={16} />
              </button>
            )}
            <span className="search-hint">
              <Search size={15} />
            </span>
          </label>
          <div className="top-actions">
            <button
              className="icon-button mobile-search-button"
              aria-label={t.search}
              onClick={() => setSearchOpen(true)}
            >
              <Search size={18} />
            </button>
            <LanguageSelector />

            <button
              className="icon-button"
              onClick={toggleTheme}
              aria-label={t.theme}
            >
              {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
            </button>
            {me ? (
              <button
                className="account-button"
                aria-label={t.profile}
                onClick={openOwnProfile}
              >
                <Avatar name={me.username} src={me.avatarUrl} size="small" />
              </button>
            ) : (
              <button
                className="button button-small button-ink"
                onClick={() => setAuth("login")}
              >
                {t.signin}
                <ArrowUpRight size={15} />
              </button>
            )}
          </div>
        </div>
      </header>
      <div className="layout">
        <aside className="sidebar">
          <div className="sidebar-sticky">
            <p className="sidebar-tagline">{t.tagline}</p>
            <PrimaryNavigation
              locale={locale}
              me={me ?? null}
              kind={kind}
              onNavigate={navigate}
              onProfile={openOwnProfile}
              onCreate={() => requireAccount(() => setCompose(true))}
            />
            <div className="sidebar-note">
              <MessageCircle size={21} />
              <p>{t.communityNote}</p>
            </div>
            <div className="sidebar-bottom">
              <span className="live-dot" />
              {t.local}
              <Link href="/normas">
                {t.norms}
                <ArrowUpRight size={12} />
              </Link>
            </div>
          </div>
        </aside>
        <main id="main" className="main-feed">
          <section className="feed-intro">
            <div className="intro-heading">
              <h1>{title}</h1>
              <div
                className="view-controls"
                role="group"
                aria-label={t.feedView}
              >
                <button
                  className="icon-button"
                  aria-label={t.comfortable}
                  aria-pressed={density === "comfortable"}
                  onClick={() => {
                    setDensity("comfortable");
                    savePreference("buzzup-density", "comfortable");
                  }}
                >
                  <LayoutList size={18} />
                </button>
                <button
                  className="icon-button"
                  aria-label={t.compact}
                  aria-pressed={density === "compact"}
                  onClick={() => {
                    setDensity("compact");
                    savePreference("buzzup-density", "compact");
                  }}
                >
                  <Rows3 size={18} />
                </button>
              </div>
            </div>
            <p>{t.subheading}</p>
          </section>
          <div className="feed-tabs" aria-label={t.forYou}>
            <span
              className="tab-indicator"
              style={
                {
                  "--tab-index":
                    kind === "following" ? 1 : kind === "saved" ? 2 : 0,
                } as CSSProperties
              }
              aria-hidden="true"
            />
            {navigation.map(({ key, label }) => (
              <button
                aria-pressed={kind === key}
                className={kind === key ? "selected" : ""}
                key={key}
                onClick={() => navigate(key)}
              >
                {label}
              </button>
            ))}
            <div className="tabs-spacer" />
            <button
              className={`icon-button refresh-feed ${isValidating ? "is-refreshing" : ""}`}
              aria-label={t.refresh}
              disabled={isValidating}
              onClick={() => void refreshFeed().catch(() => {})}
            >
              <RotateCw size={17} />
            </button>
          </div>
          <details className="mobile-discovery">
            <summary>
              {message(
                locale,
                "Explore categories and trends",
                "Explorar categorías y tendencias",
              )}
            </summary>
            <DiscoveryPanel
              locale={locale}
              onCategory={(value) => {
                setKind("discover");
                setTopic(value);
                setQuery("");
                setDebounced("");
              }}
            />
          </details>
          <PeopleResults query={debounced} locale={locale} viewer={identity} />
          <div className="topic-filters" aria-label={t.topics}>
            {["all", ...new Set([topic !== "all" ? topic : "general"])].map(
              (k) => (
                <button
                  key={k}
                  className={topic === k ? "selected" : ""}
                  aria-pressed={topic === k}
                  onClick={() => setTopic(k)}
                >
                  {k === "all" ? t.all : (t[k as keyof typeof t] ?? k)}
                </button>
              ),
            )}
          </div>
          <button
            className="composer-prompt"
            onClick={() => requireAccount(() => setCompose(true))}
          >
            <Avatar name={me?.username ?? "you"} />
            <span>{t.write}</span>
            <span className="composer-plus">
              <Feather size={20} />
            </span>
          </button>
          {accountError && (
            <div className="session-notice" role="status">
              <p>{errorText(accountError, locale)}</p>
              <button
                className="button button-outline"
                onClick={() => void mutate("account").catch(() => {})}
              >
                {t.retry}
              </button>
            </div>
          )}
          {me?.needsAgreements && (
            <div className="session-notice">
              <p>
                {message(
                  locale,
                  "Review the agreements before posting or interacting.",
                  "Revisa los acuerdos antes de publicar o interactuar.",
                )}
              </p>
              <button
                className="button button-outline"
                onClick={() => show({ type: "legal" })}
              >
                {message(locale, "Review agreements", "Revisar acuerdos")}
              </button>
            </div>
          )}
          <div className="feed-list" aria-busy={isLoading}>
            {isLoading && items.length > 0 && (
              <p className="feed-update" role="status">
                {t.loading}…
              </p>
            )}
            {isLoading && items.length === 0 && (
              <div aria-label={t.loading}>
                {[1, 2, 3].map((i) => (
                  <div className="post-skeleton" key={i}>
                    <span />
                    <div />
                    <div />
                    <div />
                  </div>
                ))}
              </div>
            )}
            {error ? (
              <div className="empty-state error-state">
                <Wind size={30} />
                <h2>{t.offline}</h2>
                <p>{t.offlineBody}</p>
                <button
                  className="button button-outline"
                  onClick={() => void refreshFeed().catch(() => {})}
                >
                  {t.retry}
                </button>
              </div>
            ) : !isLoading && items.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">
                  <Feather size={28} />
                </span>
                <h2>
                  {kind === "following"
                    ? t.emptyFollowing
                    : kind === "saved"
                      ? t.emptySaved
                      : t.empty}
                </h2>
                <p>
                  {kind === "following"
                    ? t.emptyFollowingBody
                    : kind === "saved"
                      ? t.emptySavedBody
                      : t.emptyBody}
                </p>
              </div>
            ) : (
              items.map((post) => (
                <PostCard
                  onEdited={(saved) => {
                    setPatches((current) => ({
                      ...current,
                      [`${identity}:${saved.id}`]: {
                        ...current[`${identity}:${saved.id}`],
                        ...postEditPatch(saved),
                      },
                    }));
                    setToast(
                      message(
                        locale,
                        "Post updated",
                        "Publicación actualizada",
                      ),
                    );
                    void refresh().catch(() => {});
                  }}
                  key={post.id}
                  post={post}
                  me={me ?? null}
                  locale={locale}
                  likePending={pendingKeys.includes(
                    `${identity}:${post.id}:isLiked`,
                  )}
                  savePending={pendingKeys.includes(
                    `${identity}:${post.id}:isSaved`,
                  )}
                  followPending={pendingKeys.includes(
                    `${identity}:/relationships/${post.authorId}/follow`,
                  )}
                  onOpen={(index) => openPost(post.id, index)}
                  onRepost={() =>
                    requireAccount(() => void togglePost(post, "isReposted"))
                  }
                  repostPending={pendingKeys.includes(
                    `${identity}:${post.id}:isReposted`,
                  )}
                  onDownloads={async () => {
                    await act(`/posts/${post.id}/downloads`, {
                      value: !post.allowDownloads,
                    });
                  }}
                  onLike={() =>
                    requireAccount(() => void togglePost(post, "isLiked"))
                  }
                  onSave={() =>
                    requireAccount(() => void togglePost(post, "isSaved"))
                  }
                  onFollow={() =>
                    requireAccount(
                      () =>
                        void act(`/relationships/${post.authorId}/follow`, {
                          value: !post.isFollowing,
                        }),
                    )
                  }
                  onShare={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        `${location.origin}/post/${post.id}`,
                      );
                      setToast(t.linked);
                    } catch {
                      openPost(post.id);
                    }
                  }}
                  onRemove={async () => {
                    await api(`/posts/${post.id}`, { method: "DELETE" });
                    setToast(
                      message(locale, "Post withdrawn", "Publicación retirada"),
                    );
                    await Promise.allSettled([
                      refreshFeed(
                        (current) =>
                          current?.map((page) => ({
                            ...page,
                            items: page.items.filter((p) => p.id !== post.id),
                          })),
                        { revalidate: false },
                      ),
                    ]);
                    await Promise.allSettled([refresh(), mutate("discovery")]);
                  }}
                />
              ))
            )}
          </div>
          {!isLoading && pages?.at(-1)?.nextCursor && (
            <button
              className="button button-outline load-more"
              disabled={isValidating}
              onClick={() => void setSize(size + 1).catch(() => {})}
            >
              {isValidating ? t.loading : t.loadMore}
            </button>
          )}
          <footer className="feed-footer">
            <Image
              src="/brand/buzzup-symbol.svg"
              width="28"
              height="28"
              alt="BuzzUp"
            />
            <p>{t.localBody}</p>
            <Link href="/ayuda" className="help-link">
              {message(locale, "How to use BuzzUp", "Cómo usar BuzzUp")}
            </Link>
            <button
              className="button button-outline"
              onClick={() =>
                window.scrollTo({
                  top: 0,
                  behavior: window.matchMedia(
                    "(prefers-reduced-motion: reduce)",
                  ).matches
                    ? "instant"
                    : "smooth",
                })
              }
            >
              <ArrowUp size={16} />
              {t.backTop}
            </button>
          </footer>
        </main>
        <aside className="right-rail">
          <div className="right-sticky">
            {!me && (
              <section className="welcome-panel">
                <div className="welcome-orbit" aria-hidden="true">
                  <Image
                    src="/brand/buzzup-symbol.svg"
                    width="62"
                    height="62"
                    alt=""
                  />
                  <span className="orbit-bubble">
                    {message(locale, "hello.", "hola.")}
                  </span>
                  <span className="orbit-bubble">BuzzUp</span>
                </div>
                <h2>{t.join}</h2>
                <p>{t.joinBody}</p>
                <button
                  className="button button-ink"
                  onClick={() => setAuth("register")}
                >
                  {t.joinCta}
                  <ArrowRight size={17} />
                </button>
              </section>
            )}
            <DiscoveryPanel
              locale={locale}
              onCategory={(value) => {
                setKind("discover");
                setTopic(value);
                setQuery("");
                setDebounced("");
              }}
            />
            {!!people?.length && (
              <section className="rail-section">
                <div className="section-heading">
                  <h2>{t.people}</h2>
                  <Users size={17} />
                </div>
                {people.slice(0, 3).map((p) => (
                  <div className="suggestion" key={p.id}>
                    <Link
                      href={`/u/${p.username}`}
                      aria-label={`@${p.username}`}
                    >
                      <Avatar
                        name={p.username}
                        src={p.avatarUrl}
                        size="small"
                      />
                    </Link>
                    <div>
                      <Link href={`/u/${p.username}`}>
                        <strong>{p.displayName}</strong>
                      </Link>
                      <span>@{p.username}</span>
                    </div>
                    <button
                      className="follow-small"
                      aria-label={`${t.follow} @${p.username}`}
                      disabled={pendingKeys.includes(
                        `${identity}:/relationships/${p.id}/follow`,
                      )}
                      onClick={() =>
                        requireAccount(
                          () =>
                            void act(`/relationships/${p.id}/follow`, {
                              value: true,
                            }),
                        )
                      }
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                ))}
              </section>
            )}
            <section className="privacy-note">
              <ShieldCheck size={20} />
              <div>
                <h3>{t.privacy}</h3>
                <p>{t.privacyBody}</p>
              </div>
            </section>
            <div className="rail-footer">
              <Link href="/ayuda">{message(locale, "Help", "Ayuda")}</Link>
              <Link href="/normas">{t.norms}</Link>
              <Link href="/legal">
                {message(locale, "Legal center", "Centro legal")}
              </Link>
              <CookieSettingsLink locale={locale} />
              <span>© {new Date().getFullYear()} BuzzUp</span>
            </div>
          </div>
        </aside>
      </div>
      <PrimaryNavigation
        locale={locale}
        me={me ?? null}
        kind={kind}
        mobile
        onNavigate={navigate}
        onProfile={openOwnProfile}
        onCreate={() => requireAccount(() => setCompose(true))}
      />
      <Sheet
        closeLabel={t.close}
        open={dialog.open}
        onOpenChange={(open) => {
          if (!open) dismiss();
        }}
        title={
          panel.type === "legal"
            ? message(locale, "Review your agreements", "Revisa tus acuerdos")
            : panelTitle
        }
        wide={panel.type === "post"}
        layout={
          panel.type === "post"
            ? "media"
            : panel.type === "compose"
              ? "compose"
              : panel.type === "settings"
                ? "profile"
                : "default"
        }
        description={panelDescription}
      >
        {panel.type === "search" && (
          <form
            className="form-stack"
            onSubmit={(e) => {
              e.preventDefault();
              setDebounced(query);
              dismiss();
            }}
          >
            <label>
              {t.search}
              <input
                name="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setKind("discover");
                }}
              />
            </label>
            <button className="button button-ink" type="submit">
              <Search size={17} />
              {message(locale, "View results", "Ver resultados")}
            </button>
          </form>
        )}
        {panel.type === "auth" && (
          <AuthForm
            key={panel.mode}
            mode={panel.mode}
            locale={locale}
            onSwitch={() =>
              setAuth(panel.mode === "login" ? "register" : "login")
            }
            onDone={async () => {
              await refresh();
              dismiss();
            }}
          />
        )}
        {panel.type === "compose" && me && (
          <ComposeForm
            key={me.id}
            me={me}
            locale={locale}
            onDone={async (post) => {
              setToast(t.published);
              if (post.audience === "Followers") openPost(post.id);
              else {
                dismiss();
                navigate("discover");
              }
              await refresh();
            }}
          />
        )}
        {panel.type === "legal" && me && (
          <AgreementReview
            locale={locale}
            onDone={async () => {
              await refresh();
              dismiss();
            }}
          />
        )}
        {panel.type === "settings" && me && (
          <SettingsForm
            key={me.id}
            me={me}
            locale={locale}
            onDone={async () => {
              await refresh();
              dismiss();
              setToast(t.updated);
            }}
            onLogout={async () => {
              await api("/auth/logout", { method: "POST" });
              await mutate("account", null, { revalidate: false });
              setReplyDrafts({});
              setPatches({});
              dismiss();
              navigate("discover");
              await refresh();
            }}
          />
        )}
        {panel.type === "post" && (
          <Conversation
            key={`${identity}:${panel.id}`}
            id={panel.id}
            initialPost={items.find((p) => p.id === panel.id)}
            initialMediaIndex={panel.mediaIndex}
            onMediaIndexChange={(mediaIndex) =>
              setDialog((d) =>
                d.panel.type === "post"
                  ? { ...d, panel: { ...d.panel, mediaIndex } }
                  : d,
              )
            }
            me={me ?? null}
            locale={locale}
            draft={replyDrafts[`${identity}:${panel.id}`] ?? ""}
            onDraftChange={(value) =>
              setReplyDrafts((current) => ({
                ...current,
                [`${identity}:${panel.id}`]: value,
              }))
            }
            onAuth={() => requireAccount(() => {})}
            onWithdrawn={() => {
              setToast(
                message(locale, "Post withdrawn", "Publicación retirada"),
              );
              dismiss();
            }}
            onReplied={() => refreshFeed()}
          />
        )}
      </Sheet>
      <div
        className="toast"
        data-visible={!!toast}
        role="status"
        aria-atomic="true"
      >
        <MessageCircle size={17} />
        {toast}
        <button
          className="icon-button"
          aria-label={t.close}
          onClick={() => setToast("")}
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
