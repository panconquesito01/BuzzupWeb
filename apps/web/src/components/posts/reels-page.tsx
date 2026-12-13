"use client";
import { message } from "@/lib/i18n/messages";

import { useRef, useState } from "react";
import { useRouter } from "@/components/navigation/use-localized-router";
import Link from "@/components/navigation/localized-link";
import useSWR from "swr";
import useSWRInfinite from "swr/infinite";
import { ChevronUp, ChevronDown, Film } from "lucide-react";
import { api, currentAccount, type FeedPage } from "@/lib/api";
import { copy, errorText } from "@/lib/copy";
import { useReelNavigation } from "./use-reel-navigation";
import { Conversation } from "@/components/conversation";
import { useSitePreferences } from "@/components/navigation/site-preferences";
export function ReelsPage() {
  const { locale } = useSitePreferences(),
    t = copy(locale),
    router = useRouter();
  const { data: me } = useSWR("account", currentAccount, {
    shouldRetryOnError: false,
  });
  const viewer = me?.id ?? "guest";
  const { data, error, isLoading, size, setSize, mutate } =
    useSWRInfinite<FeedPage>(
      (page, previous) =>
        page && !previous?.nextCursor
          ? null
          : ["reels", viewer, page ? previous?.nextCursor : ""],
      ([, , cursor]) => {
        const params = new URLSearchParams({ kind: "reels" });
        if (cursor) params.set("cursor", String(cursor));
        return api<FeedPage>(`/feed?${params}`);
      },
      { shouldRetryOnError: false },
    );
  const [index, setIndex] = useState(0),
    [moving, setMoving] = useState(false),
    [moveError, setMoveError] = useState(""),
    [drafts, setDrafts] = useState<Record<string, string>>({});
  const posts = [
    ...new Map(
      (data?.flatMap((p) => p.items) ?? []).map((p) => [p.id, p]),
    ).values(),
  ];
  const currentIndex = Math.min(index, Math.max(posts.length - 1, 0)),
    post = posts[currentIndex],
    more = !!data?.at(-1)?.nextCursor;
  const advancing = useRef(false),
    workspace = useRef<HTMLDivElement>(null);
  async function next() {
    if (advancing.current) return;
    if (currentIndex + 1 < posts.length) {
      setIndex(currentIndex + 1);
      return;
    }
    if (!more) return;
    advancing.current = true;
    setMoving(true);
    setMoveError("");
    try {
      await setSize(size + 1);
      // Keep the requested position while SWR commits the next page.
      // The rendered index remains clamped if the page is empty.
      setIndex(currentIndex + 1);
    } catch (e) {
      setMoveError(errorText(e, locale));
    } finally {
      advancing.current = false;
      setMoving(false);
    }
  }
  function previous() {
    if (!advancing.current) setIndex(Math.max(0, currentIndex - 1));
  }
  useReelNavigation({ workspace, next, previous, enabled: !!post && !moving });
  return (
    <main id="main" className="reels-page">
      <header className="reels-page-heading">
        <div>
          <Film size={22} />
          <h1>Reels</h1>
        </div>
        <p>
          {message(
            locale,
            "Watch. Connect. Keep the conversation going.",
            "Mira, conecta y sigue la conversación.",
          )}
        </p>
      </header>
      {isLoading && <p role="status">{t.loading}…</p>}
      {error && (
        <div className="empty-state">
          <p>{errorText(error, locale)}</p>
          <button
            className="button button-outline"
            onClick={() => void mutate().catch(() => {})}
          >
            {t.retry}
          </button>
        </div>
      )}
      {!isLoading && !error && !post && (
        <div className="empty-state">
          <Film size={34} />
          <h2>
            {message(
              locale,
              "Your next video starts here.",
              "El próximo vídeo empieza aquí.",
            )}
          </h2>
          <p>
            {message(
              locale,
              "Upload a video up to 90 seconds and choose Publish as a reel.",
              "Sube un vídeo de hasta 90 segundos y marca Publicar como reel.",
            )}
          </p>
          <Link className="button button-ink" href="/create">
            {t.create}
          </Link>
        </div>
      )}
      {post && (
        <div className="reel-workspace" ref={workspace}>
          <Conversation
            key={post.id + viewer}
            id={post.id}
            me={me ?? null}
            locale={locale}
            initialPost={post}
            presentation="reel"
            draft={drafts[post.id] ?? ""}
            onDraftChange={(value) =>
              setDrafts((previous) => ({ ...previous, [post.id]: value }))
            }
            onAuth={() =>
              router.push(me?.needsAgreements ? "/settings" : "/sign-in")
            }
            onReplied={() => mutate()}
          />
          <p className="sr-only" aria-live="polite" aria-atomic="true">
            {message(locale, "Reel", "Reel")} {currentIndex + 1} /{" "}
            {posts.length}
          </p>
          <nav
            className="reel-pager"
            aria-label={message(locale, "Browse reels", "Recorrer reels")}
          >
            <button
              className="icon-button"
              aria-label={message(locale, "Previous reel", "Reel anterior")}
              title={message(locale, "Previous reel", "Reel anterior")}
              disabled={currentIndex === 0 || moving}
              onClick={previous}
            >
              <ChevronUp size={23} />
            </button>
            <span>
              {currentIndex + 1} / {posts.length}
              {more ? "+" : ""}
            </span>
            <button
              className="icon-button"
              aria-label={message(locale, "Next reel", "Siguiente reel")}
              title={message(locale, "Next reel", "Siguiente reel")}
              disabled={moving || (!more && currentIndex === posts.length - 1)}
              onClick={() => void next()}
            >
              <ChevronDown size={23} />
            </button>
          </nav>
        </div>
      )}
      {post && (
        <p className="reel-navigation-hint">
          {message(
            locale,
            "Scroll over the video or use ↑ ↓ to browse. Comments scroll separately.",
            "Desplázate sobre el vídeo o usa ↑ ↓ para cambiar de reel. Los comentarios se desplazan por separado.",
          )}
        </p>
      )}
      {moveError && (
        <p className="form-error" role="alert">
          {moveError}
        </p>
      )}
    </main>
  );
}
