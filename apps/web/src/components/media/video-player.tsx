"use client";
import { message } from "@/lib/i18n/messages";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Play, Pause, Maximize2 } from "lucide-react";
import { claimPlayback, playbackAllowed } from "./playback-coordinator";
import { useVideoControls } from "./use-video-controls";
import { VideoControls } from "./video-controls";
import { usePlaybackPreferences } from "./playback-preferences";
import type { Media, Locale } from "@/lib/api";
export function VideoPlayer({
  media,
  locale,
  reel = false,
  onOpen,
}: {
  media: Media;
  locale: Locale;
  reel?: boolean;
  onOpen?: () => void;
}) {
  const animated = media.kind === "gif",
    immersive = reel && !animated,
    en = locale === "en";
  const preferences = usePlaybackPreferences();
  const video = useRef<HTMLVideoElement>(null),
    frame = useRef<HTMLDivElement>(null),
    manuallyPaused = useRef(false);
  const [playing, setPlaying] = useState(false),
    [muted, setMuted] = useState(animated || preferences.muted),
    [position, setPosition] = useState(0),
    [duration, setDuration] = useState(media.duration),
    [full, setFull] = useState(false),
    [blocked, setBlocked] = useState(false),
    [error, setError] = useState("");
  const controls = useVideoControls(playing, !animated);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    let visible = false,
      disposed = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (
        !visible ||
        document.visibilityState !== "visible" ||
        !playbackAllowed(element)
      )
        element.pause();
      else if (
        (immersive || animated) &&
        !reduced.matches &&
        !manuallyPaused.current
      ) {
        void element.play().catch((reason: unknown) => {
          if (!disposed && !element.paused) return;
          if (
            !disposed &&
            reason instanceof DOMException &&
            reason.name === "NotAllowedError" &&
            !animated
          )
            setBlocked(true);
        });
      }
    };
    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0].intersectionRatio >= 0.65;
        sync();
      },
      { threshold: [0, 0.65] },
    );
    observer.observe(element);
    document.addEventListener("visibilitychange", sync);
    const preferenceChanged = () => {
      if (reduced.matches) element.pause();
      else sync();
    };
    reduced.addEventListener("change", preferenceChanged);
    return () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", preferenceChanged);
      element.pause();
    };
  }, [immersive, animated]);
  useEffect(() => {
    const changed = () => setFull(document.fullscreenElement === frame.current);
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  async function playback() {
    const element = video.current;
    if (!element) return;
    setError("");
    controls.reveal();
    if (element.paused) {
      manuallyPaused.current = false;
      try {
        await element.play();
        setBlocked(false);
      } catch {
        setError(
          message(
            locale,
            "Playback could not start. Try again.",
            "No pudimos reproducir el vídeo. Inténtalo de nuevo.",
          ),
        );
      }
    } else {
      manuallyPaused.current = true;
      element.pause();
    }
  }
  function sound() {
    const nextMuted = !muted;
    preferences.setMuted(nextMuted);
    if (video.current) video.current.muted = nextMuted;
  }
  function seek(value: number) {
    const element = video.current;
    if (!element || !Number.isFinite(duration) || duration <= 0) return;
    const next = Math.max(0, Math.min(duration, value));
    element.currentTime = next;
    setPosition(next);
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await frame.current?.requestFullscreen();
    } catch {
      setError(
        message(
          locale,
          "Fullscreen is unavailable in this browser.",
          "La pantalla completa no está disponible en este navegador.",
        ),
      );
    }
  }
  function keys(event: KeyboardEvent<HTMLDivElement>) {
    if (
      animated ||
      event.target !== event.currentTarget ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    if (event.key === " " || event.key.toLowerCase() === "k") {
      event.preventDefault();
      void playback();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      seek(
        (video.current?.currentTime ?? 0) +
          (event.key === "ArrowLeft" ? -10 : 10),
      );
    } else if (event.key.toLowerCase() === "m") {
      event.preventDefault();
      sound();
    } else if (event.key.toLowerCase() === "f") {
      event.preventDefault();
      void fullscreen();
    }
  }
  return (
    <div
      ref={frame}
      className={`video-player ${immersive ? "immersive-video" : ""} ${animated ? "animated-gif" : ""}`}
      tabIndex={animated ? undefined : 0}
      role="group"
      aria-label={
        en
          ? animated
            ? "GIF"
            : "Video player"
          : animated
            ? "GIF"
            : "Reproductor de vídeo"
      }
      onKeyDown={keys}
      onPointerMove={controls.reveal}
      onPointerDown={controls.drag}
      onPointerUp={controls.release}
      onPointerCancel={controls.release}
      onFocusCapture={() => {
        if (document.documentElement.dataset.input === "keyboard")
          controls.focus();
        else controls.reveal();
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) controls.blur();
      }}
    >
      <video
        data-media-id={media.id}
        data-media-kind={media.kind}
        crossOrigin={media.id.startsWith("giphy:") ? "anonymous" : undefined}
        ref={video}
        src={media.url}
        poster={media.posterUrl ?? undefined}
        width={media.width > 0 ? media.width : undefined}
        height={media.height > 0 ? media.height : undefined}
        controls={false}
        controlsList="nodownload"
        playsInline
        muted={animated || preferences.muted}
        loop={immersive || animated}
        preload={immersive ? "none" : "metadata"}
        onClick={() => void playback()}
        onPlay={(event) => {
          if (claimPlayback(event.currentTarget)) {
            setPlaying(true);
            setBlocked(false);
          }
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onVolumeChange={(event) => {
          if (animated && !event.currentTarget.muted)
            event.currentTarget.muted = true;
          setMuted(event.currentTarget.muted);
        }}
        onTimeUpdate={(event) => {
          if (!animated) setPosition(event.currentTarget.currentTime);
        }}
        onLoadedMetadata={(event) => {
          const length = event.currentTarget.duration;
          if (Number.isFinite(length)) setDuration(length);
        }}
        onError={() =>
          setError(
            message(
              locale,
              "This video is unavailable. Reload the conversation to try again.",
              "Este vídeo no está disponible. Actualiza la conversación para intentarlo de nuevo.",
            ),
          )
        }
        aria-label={
          media.alt || message(locale, "Post video", "Vídeo de la publicación")
        }
      />
      {animated && onOpen && (
        <button
          type="button"
          className="gif-open-target"
          onClick={onOpen}
          aria-label={message(
            locale,
            "Open GIF and comments",
            "Abrir GIF y comentarios",
          )}
        >
          <span>
            <Maximize2 size={18} />
          </span>
        </button>
      )}
      {animated ? (
        <button
          type="button"
          className={`gif-playback-toggle ${playing ? "gif-playing" : ""}`}
          aria-label={
            playing
              ? message(locale, "Pause GIF", "Pausar GIF")
              : message(locale, "Play GIF", "Reproducir GIF")
          }
          title={
            playing
              ? message(locale, "Pause GIF", "Pausar GIF")
              : message(locale, "Play GIF", "Reproducir GIF")
          }
          onClick={() => void playback()}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
        </button>
      ) : (
        <>
          {blocked && (
            <button
              type="button"
              className="video-play-prompt"
              onClick={() => void playback()}
            >
              <Play size={20} fill="currentColor" />
              {message(locale, "Play with sound", "Reproducir con sonido")}
            </button>
          )}
          <VideoControls
            locale={locale}
            playing={playing}
            muted={muted}
            position={position}
            duration={duration}
            fullscreen={full}
            visible={controls.visible}
            onPlayback={() => void playback()}
            onSound={sound}
            onSeek={seek}
            onFullscreen={() => void fullscreen()}
          />
        </>
      )}
      {error && (
        <p className="video-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
