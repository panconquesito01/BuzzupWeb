"use client";
import { message } from "@/lib/i18n/messages";

import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
} from "lucide-react";
import type { CSSProperties } from "react";
import type { Locale } from "@/lib/api";
export function formatTime(value: number) {
  const seconds = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
export function VideoControls({
  locale,
  playing,
  muted,
  position,
  duration,
  fullscreen,
  visible,
  onPlayback,
  onSound,
  onSeek,
  onFullscreen,
}: {
  locale: Locale;
  playing: boolean;
  muted: boolean;
  position: number;
  duration: number;
  fullscreen: boolean;
  visible: boolean;
  onPlayback: () => void;
  onSound: () => void;
  onSeek: (seconds: number) => void;
  onFullscreen: () => void;
}) {
  const available = duration > 0;
  const playLabel = playing
    ? message(locale, "Pause video", "Pausar vídeo")
    : message(locale, "Play video", "Reproducir vídeo");
  const soundLabel = muted
    ? message(locale, "Turn sound on", "Activar sonido")
    : message(locale, "Mute video", "Silenciar vídeo");
  const fullLabel = fullscreen
    ? message(locale, "Exit fullscreen", "Salir de pantalla completa")
    : message(locale, "Fullscreen", "Pantalla completa");
  const progress = available
    ? Math.max(0, Math.min(100, (position / duration) * 100))
    : 0;
  return (
    <div
      className="video-controls"
      data-visible={visible}
      data-playing={playing}
      role="group"
      aria-label={message(locale, "Video controls", "Controles de vídeo")}
    >
      <div className="video-center-controls video-transient">
        <button
          type="button"
          className="video-control video-skip"
          disabled={!available || position <= 0}
          aria-label={message(
            locale,
            "Back 10 seconds",
            "Retroceder 10 segundos",
          )}
          title={message(locale, "Back 10 seconds", "Retroceder 10 segundos")}
          onClick={() => onSeek(position - 10)}
        >
          <RotateCcw size={28} strokeWidth={1.7} />
          <span aria-hidden="true">10</span>
        </button>
        <button
          type="button"
          className="video-control video-play"
          aria-label={playLabel}
          title={playLabel}
          onClick={onPlayback}
        >
          {playing ? (
            <Pause size={28} fill="currentColor" strokeWidth={1.5} />
          ) : (
            <Play size={30} fill="currentColor" strokeWidth={1.5} />
          )}
        </button>
        <button
          type="button"
          className="video-control video-skip"
          disabled={!available || position >= duration}
          aria-label={message(
            locale,
            "Forward 10 seconds",
            "Adelantar 10 segundos",
          )}
          title={message(locale, "Forward 10 seconds", "Adelantar 10 segundos")}
          onClick={() => onSeek(position + 10)}
        >
          <RotateCw size={28} strokeWidth={1.7} />
          <span aria-hidden="true">10</span>
        </button>
      </div>
      <div className="video-timestamp video-transient" aria-hidden="true">
        <span>{formatTime(position)}</span>
        <span className="video-time-divider">/</span>
        <span className="video-total">{formatTime(duration)}</span>
      </div>
      <div className="video-utility-controls">
        <button
          type="button"
          className="video-control video-fullscreen video-transient"
          aria-label={fullLabel}
          title={fullLabel}
          onClick={onFullscreen}
        >
          {fullscreen ? (
            <Minimize size={18} strokeWidth={1.8} />
          ) : (
            <Maximize size={18} strokeWidth={1.8} />
          )}
        </button>
        <button
          type="button"
          className="video-control video-sound"
          aria-label={soundLabel}
          title={soundLabel}
          aria-pressed={!muted}
          onClick={onSound}
        >
          {muted ? (
            <VolumeX size={19} strokeWidth={1.8} />
          ) : (
            <Volume2 size={19} strokeWidth={1.8} />
          )}
        </button>
      </div>
      <div className="video-progress">
        <input
          className="video-seek"
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={Math.min(position, duration || 1)}
          disabled={!available}
          style={{ "--video-progress": `${progress}%` } as CSSProperties}
          aria-label={message(
            locale,
            "Seek video",
            "Avanzar o retroceder el vídeo",
          )}
          aria-valuetext={`${formatTime(position)} / ${formatTime(duration)}`}
          onChange={(event) => onSeek(Number(event.target.value))}
        />
      </div>
    </div>
  );
}
