import { api, ApiError, type Locale } from "./api";
export type GifConfig = {
  enabled: boolean;
  provider: string;
  webApiKey: string | null;
  rating: string;
};
export type CatalogGif = {
  id: string;
  title: string;
  preview: string;
  url: string;
  width: number;
  height: number;
};
export const gifConfig = () => api<GifConfig>("/gifs/config");
export function gifMediaUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      /^(media[0-4]?|i)\.giphy\.com$/.test(url.hostname)
    );
  } catch {
    return false;
  }
}
function item(
  raw: Record<string, unknown>,
  original = false,
): CatalogGif | null {
  if (
    typeof raw.id !== "string" ||
    !/^[a-zA-Z0-9]{1,100}$/.test(raw.id) ||
    raw.type !== "gif" ||
    !["g", "pg"].includes(String(raw.rating))
  )
    return null;
  const images = raw.images as
    | Record<
        string,
        { url?: string; mp4?: string; width?: string; height?: string }
      >
    | undefined;
  if (!images) return null;
  const motion =
      original && images.original?.mp4
        ? images.original
        : images.fixed_width?.mp4
          ? images.fixed_width
          : images.original,
    still = original
      ? (images.original_still ?? images.fixed_width_still)
      : (images.fixed_width_still ?? images.original_still);
  const url = motion?.mp4,
    preview = still?.url,
    width = Number(motion?.width),
    height = Number(motion?.height);
  if (
    !gifMediaUrl(url) ||
    !gifMediaUrl(preview) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  )
    return null;
  return {
    id: raw.id,
    title:
      typeof raw.title === "string"
        ? raw.title.trim().slice(0, 200) || "GIF"
        : "GIF",
    preview,
    url,
    width,
    height,
  };
}
async function request(
  config: GifConfig,
  path: string,
  params: URLSearchParams,
  signal: AbortSignal,
) {
  if (!config.enabled || !config.webApiKey)
    throw new ApiError("gif_not_configured", 503);
  params.set("api_key", config.webApiKey);
  params.set("rating", "pg");
  let response: Response;
  try {
    response = await fetch(`https://api.giphy.com/v1/gifs/${path}?${params}`, {
      signal,
      credentials: "omit",
      cache: "no-store",
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new ApiError("gif_service_unavailable", 503);
  }
  if (!response.ok)
    throw new ApiError(
      response.status === 429
        ? "gif_rate_limited"
        : response.status === 404
          ? "gif_unavailable"
          : "gif_service_unavailable",
      response.status,
    );
  return response.json();
}
export async function searchGifs(
  config: GifConfig,
  query: string,
  offset: number,
  locale: Locale,
  signal: AbortSignal,
) {
  if (!query.trim())
    return { items: [] as CatalogGif[], more: false, nextOffset: 0 };
  const params = new URLSearchParams({ limit: "24", offset: String(offset) });
  if (query) {
    params.set("q", query);
    params.set("lang", locale === "zh" ? "zh-CN" : locale);
  }
  const response = await request(config, "search", params, signal);
  if (!Array.isArray(response.data))
    throw new ApiError("gif_service_unavailable", 503);
  const items = (
    response.data.map((raw: Record<string, unknown>) =>
      item(raw),
    ) as (CatalogGif | null)[]
  ).filter((gif): gif is CatalogGif => !!gif);
  return {
    items,
    nextOffset: offset + response.data.length,
    more:
      response.data.length > 0 &&
      offset + response.data.length <
        Number(response.pagination?.total_count ?? 0),
  };
}
export async function resolveGif(
  config: GifConfig,
  id: string,
  signal: AbortSignal,
  original = true,
) {
  if (!/^[a-zA-Z0-9]{1,100}$/.test(id)) throw new ApiError("gif_invalid", 400);
  const response = await request(
    config,
    encodeURIComponent(id),
    new URLSearchParams(),
    signal,
  );
  const gif = item(response.data ?? {}, original);
  if (!gif) throw new ApiError("gif_unavailable", 404);
  return gif;
}
