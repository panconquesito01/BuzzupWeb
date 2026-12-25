"use client";
import { useSignOut } from "@/components/privacy/sign-out";
import { message } from "@/lib/i18n/messages";

import { useSitePreferences } from "@/components/navigation/site-preferences";
import { useState } from "react";
import { useRouter } from "@/components/navigation/use-localized-router";
import Link from "@/components/navigation/localized-link";
import useSWR from "swr";
import useSWRInfinite from "swr/infinite";
import {
  Settings,
  ArrowLeft,
  LayoutGrid,
  ImageIcon,
  Film,
  Repeat2,
} from "lucide-react";
import {
  api,
  currentAccount,
  type Profile,
  type Locale,
  type FeedPage,
} from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { Brand, Sheet } from "@/components/ui";
import { SocialPost } from "@/components/posts/social-post";
import { SettingsForm } from "@/components/profile-settings";
import { Conversation } from "@/components/conversation";
import { AgreementReview } from "@/components/legal/agreement-review";
import { PeopleList } from "./people-list";
import { ProfileHeader } from "./profile-header";
type Pane = {
  kind: "followers" | "following" | "edit" | "post" | "legal";
  id?: string;
  mediaIndex?: number;
};
export function ProfilePage({
  username,
}: {
  username: string;
  locale: Locale;
}) {
  const signOut = useSignOut();
  const router = useRouter();
  const { locale } = useSitePreferences();
  const t = copy(locale);
  const [tab, setTab] = useState("all"),
    [dialog, setDialog] = useState<{ open: boolean; pane: Pane }>({
      open: false,
      pane: { kind: "edit" },
    }),
    [pending, setPending] = useState(false),
    [actionError, setActionError] = useState(""),
    [replyDraft, setReplyDraft] = useState("");
  const { data: me, mutate: refreshMe } = useSWR("account", currentAccount, {
    shouldRetryOnError: false,
  });
  const viewer = me?.id ?? "guest";
  const {
    data: p,
    error,
    isLoading,
    mutate: refreshProfile,
  } = useSWR(
    ["profile", username, viewer],
    () => api<Profile>(`/profiles/${encodeURIComponent(username)}`),
    { shouldRetryOnError: false },
  );
  const {
    data: pages,
    error: feedError,
    isLoading: feedLoading,
    isValidating,
    size,
    setSize,
    mutate: refreshPosts,
  } = useSWRInfinite<FeedPage>(
    (page, prev) =>
      page && !prev?.nextCursor
        ? null
        : [
            "profile-posts",
            username,
            tab,
            viewer,
            page ? (prev?.nextCursor ?? "") : "",
          ],
    ([, u, k, , cursor]) => {
      const params = new URLSearchParams({ tab: String(k) });
      if (cursor) params.set("cursor", String(cursor));
      return api<FeedPage>(
        `/profiles/${encodeURIComponent(String(u))}/posts?${params}`,
      );
    },
    { shouldRetryOnError: false },
  );
  const posts = [
    ...new Map(
      (pages?.flatMap((p) => p.items) ?? []).map((p) => [p.id, p]),
    ).values(),
  ];
  function show(pane: Pane) {
    setDialog({ open: true, pane });
  }
  function auth() {
    if (me?.needsAgreements) show({ kind: "legal" });
    else router.push("/sign-in");
  }
  async function refresh() {
    await Promise.allSettled([refreshMe(), refreshProfile(), refreshPosts()]);
  }
  async function follow() {
    if (!me || me.needsAgreements) {
      auth();
      return;
    }
    if (!p || pending) return;
    const value = !p.isFollowing;
    setPending(true);
    setActionError("");
    try {
      await api(`/relationships/${p.id}/follow`, {
        method: "PUT",
        body: JSON.stringify({ value }),
      });
      await refreshProfile(
        {
          ...p,
          isFollowing: value,
          followers: Math.max(0, p.followers + (value ? 1 : -1)),
        },
        { revalidate: false },
      );
      await Promise.allSettled([refreshProfile(), refreshPosts()]);
    } catch (e) {
      setActionError(errorText(e, locale));
    } finally {
      setPending(false);
    }
  }
  const pane = dialog.pane;
  const title =
    pane.kind === "edit"
      ? t.profileSettings
      : pane.kind === "post"
        ? t.conversation
        : pane.kind === "legal"
          ? message(locale, "Review agreements", "Revisar acuerdos")
          : pane.kind === "followers"
            ? t.followers
            : t.following;
  return (
    <div className="profile-page">
      <header className="social-page-top">
        <Brand />
        <nav>
          <Link
            href="/"
            aria-label={message(locale, "Back to feed", "Volver al feed")}
          >
            <ArrowLeft size={18} />
            {message(locale, "Feed", "Inicio")}
          </Link>
          <Link href="/reels">Reels</Link>
          {me && (
            <Link
              href="/settings"
              aria-label={message(locale, "Settings", "Configuración")}
            >
              <Settings size={20} />
            </Link>
          )}
        </nav>
      </header>
      <main id="main">
        {isLoading && <p role="status">{t.loading}…</p>}
        {error && (
          <div className="empty-state">
            <h1>
              {message(locale, "Profile unavailable", "Perfil no disponible")}
            </h1>
            <p>{errorText(error, locale)}</p>
            <button
              className="button button-outline"
              onClick={() => void refreshProfile().catch(() => {})}
            >
              {t.retry}
            </button>
          </div>
        )}
        {p && (
          <>
            <ProfileHeader
              profile={p}
              locale={locale}
              own={me?.id === p.id}
              signedIn={!!me}
              pending={pending}
              onEdit={() => show({ kind: "edit" })}
              onFollow={() => void follow()}
              onPeople={(kind) => show({ kind })}
            >
              {actionError && (
                <p className="form-error" role="alert">
                  {actionError}
                </p>
              )}
              {me?.id === p.id && me.needsAgreements && (
                <div className="session-notice">
                  <span>
                    {message(
                      locale,
                      "Review your agreements before interacting.",
                      "Revisa tus acuerdos antes de interactuar.",
                    )}
                  </span>
                  <button
                    className="button button-outline"
                    onClick={() => show({ kind: "legal" })}
                  >
                    {message(locale, "Review", "Revisar")}
                  </button>
                </div>
              )}
            </ProfileHeader>
            <nav
              className="profile-tabs"
              aria-label={message(
                locale,
                "Profile content",
                "Contenido del perfil",
              )}
            >
              {[
                {
                  key: "all",
                  label: message(locale, "All", "Todo"),
                  Icon: LayoutGrid,
                },
                {
                  key: "photos",
                  label: message(locale, "Photos", "Fotos"),
                  Icon: ImageIcon,
                },
                {
                  key: "videos",
                  label: message(locale, "Videos", "Vídeos"),
                  Icon: Film,
                },
                {
                  key: "reposts",
                  label: message(locale, "Reposts", "Republicaciones"),
                  Icon: Repeat2,
                },
              ].map(({ key, label, Icon }) => (
                <button
                  key={key}
                  aria-pressed={tab === key}
                  aria-controls="profile-posts"
                  onClick={() => setTab(key)}
                >
                  <Icon size={17} aria-hidden="true" />
                  {label}
                </button>
              ))}
            </nav>
            <section
              id="profile-posts"
              className="profile-posts"
              aria-busy={feedLoading}
            >
              {feedLoading && <p role="status">{t.loading}…</p>}
              {feedError && (
                <div className="empty-state">
                  <p>{errorText(feedError, locale)}</p>
                  <button
                    className="button button-outline"
                    onClick={() => void refreshPosts().catch(() => {})}
                  >
                    {t.retry}
                  </button>
                </div>
              )}
              {!feedLoading && !feedError && !posts.length && (
                <div className="empty-state">
                  <h2>
                    {message(
                      locale,
                      "Nothing here yet.",
                      "Todavía no hay contenido aquí.",
                    )}
                  </h2>
                  <p>
                    {message(
                      locale,
                      "Posts visible to you will appear in this section.",
                      "Aquí aparecerán las publicaciones que puedas ver en esta sección.",
                    )}
                  </p>
                </div>
              )}
              {posts.map((post) => (
                <div key={`${viewer}:${post.id}`}>
                  {post.authorId !== p.id && (
                    <p className="repost-label">
                      {p.displayName} {message(locale, "reposted", "republicó")}
                    </p>
                  )}
                  <SocialPost
                    post={post}
                    me={me ?? null}
                    locale={locale}
                    onOpen={(mediaIndex) => {
                      setReplyDraft("");
                      show({ kind: "post", id: post.id, mediaIndex });
                    }}
                    onChanged={refresh}
                    onAuth={auth}
                  />
                </div>
              ))}
            </section>
            {pages?.at(-1)?.nextCursor && (
              <button
                className="button button-outline load-more"
                disabled={isValidating}
                onClick={() => void setSize(size + 1).catch(() => {})}
              >
                {t.loadMore}
              </button>
            )}
          </>
        )}
      </main>
      <footer className="social-page-footer">
        <Link href="/legal">
          {message(locale, "Legal center", "Centro legal")}
        </Link>
        <Link href="/ayuda">{message(locale, "Help", "Ayuda")}</Link>
      </footer>
      <Sheet
        wide={pane.kind === "post"}
        layout={
          pane.kind === "post"
            ? "media"
            : pane.kind === "edit"
              ? "profile"
              : "default"
        }
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        title={title}
        description={p ? `@${p.username}` : "BuzzUp"}
        closeLabel={t.close}
      >
        {(pane.kind === "followers" || pane.kind === "following") && (
          <PeopleList
            key={`${username}:${pane.kind}:${viewer}`}
            username={username}
            kind={pane.kind}
            me={me ?? null}
            locale={locale}
            onChanged={refresh}
            onAuth={auth}
            onNavigate={() => setDialog((d) => ({ ...d, open: false }))}
          />
        )}{" "}
        {pane.kind === "post" && pane.id && (
          <Conversation
            key={pane.id + viewer}
            id={pane.id}
            initialPost={posts.find((p) => p.id === pane.id)}
            initialMediaIndex={pane.mediaIndex}
            onMediaIndexChange={(mediaIndex) =>
              setDialog((d) => ({ ...d, pane: { ...d.pane, mediaIndex } }))
            }
            me={me ?? null}
            locale={locale}
            draft={replyDraft}
            onDraftChange={setReplyDraft}
            onAuth={auth}
            onWithdrawn={() => setDialog((d) => ({ ...d, open: false }))}
            onReplied={refreshPosts}
          />
        )}{" "}
        {pane.kind === "legal" && me && (
          <AgreementReview
            locale={locale}
            onDone={async () => {
              await refresh();
              setDialog((d) => ({ ...d, open: false }));
            }}
          />
        )}
        {pane.kind === "edit" && me && (
          <SettingsForm
            me={me}
            locale={locale}
            onDone={async () => {
              await refresh();
              setDialog((d) => ({ ...d, open: false }));
            }}
            onLogout={async () => {
              if (!(await signOut(me.id))) return;
              await refreshMe(null, { revalidate: false });
              router.push("/");
            }}
          />
        )}
      </Sheet>
    </div>
  );
}
