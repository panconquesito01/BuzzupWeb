"use client";
import { useEffect, useRef, useState } from "react";
import type { Locale, Media } from "@/lib/api";
import { errorText } from "@/lib/copy";
import { originalPhotoEdit, type PhotoEdit } from "@/lib/photo-edit";
import { uploadMedia, type UploadPurpose } from "@/lib/media-upload";
type Source = { url: string; settings: PhotoEdit };
export function usePhotoEditor({
  media,
  purpose,
  locale,
  onChange,
  onBusyChange,
}: {
  media: Media[];
  purpose: UploadPurpose;
  locale: Locale;
  onChange: (m: Media[]) => void;
  onBusyChange: (b: boolean) => void;
}) {
  const [active, setActive] = useState<(Source & { media: Media }) | null>(
      null,
    ),
    [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const sources = useRef(new Map<string, Source>()),
    urls = useRef(new Set<string>()),
    abort = useRef<AbortController | null>(null),
    lock = useRef(false);
  const focusId = useRef<string | null>(null);
  useEffect(
    () => () => {
      abort.current?.abort();
      for (const url of urls.current) URL.revokeObjectURL(url);
    },
    [],
  );
  function remember(asset: Media, file: File) {
    if (asset.kind !== "image") return;
    const url = URL.createObjectURL(file);
    urls.current.add(url);
    sources.current.set(asset.id, { url, settings: { ...originalPhotoEdit } });
  }
  function open(asset: Media) {
    if (lock.current || asset.kind !== "image") return;
    setError("");
    setActive({
      media: asset,
      ...(sources.current.get(asset.id) ?? {
        url: `/api/v1/media/${asset.id}`,
        settings: { ...originalPhotoEdit },
      }),
    });
    onBusyChange(true);
  }
  function close() {
    if (lock.current) return;
    focusId.current = active?.media.id ?? null;
    setActive(null);
    onBusyChange(false);
  }
  async function apply(blob: Blob, settings: PhotoEdit) {
    if (!active || lock.current) return;
    lock.current = true;
    setSaving(true);
    setError("");
    abort.current = new AbortController();
    try {
      const asset = await uploadMedia(
        blob,
        purpose,
        abort.current.signal,
        active.media.alt,
        "edited-photo.webp",
      );
      focusId.current = asset.id;
      sources.current.set(asset.id, { url: active.url, settings });
      onChange(media.map((m) => (m.id === active.media.id ? asset : m)));
      setActive(null);
      onBusyChange(false);
    } catch (e) {
      if (!abort.current.signal.aborted) setError(errorText(e, locale));
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }
  function takeFocusId() {
    const id = focusId.current;
    focusId.current = null;
    return id;
  }
  return { takeFocusId, active, saving, error, remember, open, close, apply };
}
