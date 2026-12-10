"use client";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import useSWR from "swr";
import useSWRInfinite from "swr/infinite";
import { Settings, ArrowLeft, CalendarDays } from "lucide-react";
import {
  api,
  currentAccount,
  type Profile,
  type Locale,
  type FeedPage,
} from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { Avatar, Brand, Sheet } from "@/components/ui";
import { SocialPost } from "@/components/posts/social-post";
import { SettingsForm } from "@/components/profile-settings";
import { Conversation } from "@/components/conversation";
import { AgreementReview } from "@/components/legal/agreement-review";
import { PeopleList } from "./people-list";
type Pane = {
  kind: "followers" | "following" | "edit" | "post" | "legal";
  id?: string;
};
export function ProfilePage({
  username,
}: {
  username: string;
  locale: Locale;
}) {
  const router = useRouter();
  const { locale } = useSitePreferences();
  const t = copy(locale),
    en = locale === "en";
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
          ? en
            ? "Review agreements"
            : "Revisar acuerdos"
          : pane.kind === "followers"
            ? t.followers
            : t.following;
  return (
    <div className="profile-page">
      <header className="social-page-top">
        <Brand />
        <nav>
          <Link href="/" aria-label={en ? "Back to feed" : "Volver al feed"}>
            <ArrowLeft size={18} />
            {en ? "Feed" : "Inicio"}
          </Link>
          <Link href="/reels">Reels</Link>
          {me && (
            <Link
              href="/settings"
              aria-label={en ? "Settings" : "Configuración"}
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
            <h1>{en ? "Profile unavailable" : "Perfil no disponible"}</h1>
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
            <section className="profile-header">
              <div className="profile-cover">
                {p.coverUrl ? (
                  <Image
                    src={p.coverUrl}
                    alt={
                      en
                        ? `Cover for ${p.displayName}`
                        : `Portada de ${p.displayName}`
                    }
                    fill
                    unoptimized
                  />
                ) : (
                  <span aria-hidden="true">↗</span>
                )}
              </div>
              <div className="profile-heading-row">
                <Avatar name={p.username} src={p.avatarUrl} size="large" />
                {me?.id === p.id ? (
                  <button
                    className="button button-outline"
                    onClick={() => show({ kind: "edit" })}
                  >
                    {en ? "Edit profile" : "Editar perfil"}
                  </button>
                ) : (
                  <button
                    className="button button-ink"
                    onClick={() => void follow()}
                    disabled={pending}
                    aria-pressed={p.isFollowing}
                  >
                    {p.isFollowing ? t.following : t.follow}
                  </button>
                )}
              </div>
              <h1>{p.displayName}</h1>
              <p className="profile-username">@{p.username}</p>
              {p.bio && <p className="profile-bio">{p.bio}</p>}
              {p.joinedAt && (
                <p className="profile-joined">
                  <CalendarDays size={15} />
                  {en ? "Joined " : "Se unió en "}
                  {new Intl.DateTimeFormat(locale, {
                    month: "long",
                    year: "numeric",
                  }).format(new Date(p.joinedAt))}
                </p>
              )}
              <div className="profile-stats">
                <button onClick={() => show({ kind: "followers" })}>
                  <strong>{p.followers}</strong>{" "}
                  {en ? "followers" : "seguidores"}
                </button>
                <button onClick={() => show({ kind: "following" })}>
                  <strong>{p.following}</strong> {en ? "following" : "seguidos"}
                </button>
                <span>
                  <strong>{p.posts}</strong> {en ? "posts" : "publicaciones"}
                </span>
              </div>
              {actionError && (
                <p className="form-error" role="alert">
                  {actionError}
                </p>
              )}
              {me?.id === p.id && me.needsAgreements && (
                <div className="session-notice">
                  <span>
                    {en
                      ? "Review your agreements before interacting."
                      : "Revisa tus acuerdos antes de interactuar."}
                  </span>
                  <button
                    className="button button-outline"
                    onClick={() => show({ kind: "legal" })}
                  >
                    {en ? "Review" : "Revisar"}
                  </button>
                </div>
              )}
            </section>
            <nav
              className="profile-tabs"
              aria-label={en ? "Profile content" : "Contenido del perfil"}
            >
              {[
                ["all", en ? "All" : "Todo"],
                ["photos", en ? "Photos" : "Fotos"],
                ["videos", en ? "Videos" : "Vídeos"],
                ["reposts", en ? "Reposts" : "Republicaciones"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  aria-pressed={tab === key}
                  onClick={() => setTab(key)}
                >
                  {label}
                </button>
              ))}
            </nav>
            <section className="profile-posts" aria-busy={feedLoading}>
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
                    {en
                      ? "Nothing here yet."
                      : "Todavía no hay contenido aquí."}
                  </h2>
                  <p>
                    {en
                      ? "Posts visible to you will appear in this section."
                      : "Aquí aparecerán las publicaciones que puedas ver en esta sección."}
                  </p>
                </div>
              )}
              {posts.map((post) => (
                <div key={`${viewer}:${post.id}`}>
                  {post.authorId !== p.id && (
                    <p className="repost-label">
                      {p.displayName} {en ? "reposted" : "republicó"}
                    </p>
                  )}
                  <SocialPost
                    post={post}
                    me={me ?? null}
                    locale={locale}
                    onOpen={() => {
                      setReplyDraft("");
                      show({ kind: "post", id: post.id });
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
        <Link href="/legal">{en ? "Legal center" : "Centro legal"}</Link>
        <Link href="/ayuda">{en ? "Help" : "Ayuda"}</Link>
      </footer>
      <Sheet
        wide={pane.kind === "post"}
        layout={pane.kind === "post" ? "media" : "default"}
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        title={title}
        description={p ? `@${p.username}` : "BuzzUp"}
        closeLabel={t.close}
      >
        {(pane.kind === "followers" || pane.kind === "following") && (
          <PeopleList
            username={username}
            kind={pane.kind}
            me={me ?? null}
            locale={locale}
            onChanged={refresh}
            onAuth={auth}
          />
        )}{" "}
        {pane.kind === "post" && pane.id && (
          <Conversation
            key={pane.id + viewer}
            id={pane.id}
            initialPost={posts.find((p) => p.id === pane.id)}
            me={me ?? null}
            locale={locale}
            draft={replyDraft}
            onDraftChange={setReplyDraft}
            onAuth={auth}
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
              await api("/auth/logout", { method: "POST" });
              await refreshMe(null, { revalidate: false });
              router.push("/");
            }}
          />
        )}
      </Sheet>
    </div>
  );
}
