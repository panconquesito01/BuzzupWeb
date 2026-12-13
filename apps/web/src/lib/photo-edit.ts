export type PhotoEdit = {
  aspect: "original" | "square" | "portrait" | "landscape";
  angle: number;
  zoom: number;
  x: number;
  y: number;
  brightness: number;
  contrast: number;
};
export const originalPhotoEdit: PhotoEdit = {
  aspect: "original",
  angle: 0,
  zoom: 1,
  x: 0,
  y: 0,
  brightness: 100,
  contrast: 100,
};
export const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));
export function photoGeometry(
  width: number,
  height: number,
  available: number,
  maxHeight: number,
  edit: PhotoEdit,
) {
  const rotated = edit.angle % 180 !== 0,
    rw = rotated ? height : width,
    rh = rotated ? width : height;
  const ratio =
    edit.aspect === "square"
      ? 1
      : edit.aspect === "portrait"
        ? 4 / 5
        : edit.aspect === "landscape"
          ? 16 / 9
          : rw / rh;
  const frameW = Math.max(1, Math.min(available, maxHeight * ratio)),
    frameH = frameW / ratio;
  const scale = Math.max(frameW / rw, frameH / rh) * edit.zoom;
  const maxX = Math.max(0, (rw * scale - frameW) / 2),
    maxY = Math.max(0, (rh * scale - frameH) / 2);
  return {
    frameW,
    frameH,
    scale,
    maxX,
    maxY,
    x: clamp(edit.x, -1, 1) * maxX,
    y: clamp(edit.y, -1, 1) * maxY,
  };
}
export async function renderPhoto(
  image: HTMLImageElement,
  edit: PhotoEdit,
  geometry: ReturnType<typeof photoGeometry>,
) {
  if (!image.complete || !image.naturalWidth)
    throw new Error("photo_not_ready");
  const { frameW, frameH, scale, x, y } = geometry;
  const factor = Math.min(1, 2048 / (frameW / scale), 2048 / (frameH / scale));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(2, Math.round((frameW / scale) * factor));
  canvas.height = Math.max(2, Math.round((frameH / scale) * factor));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("photo_render_failed");
  ctx.scale(canvas.width / frameW, canvas.height / frameH);
  ctx.translate(frameW / 2 + x, frameH / 2 + y);
  ctx.rotate((edit.angle * Math.PI) / 180);
  ctx.filter = `brightness(${edit.brightness}%) contrast(${edit.contrast}%)`;
  ctx.drawImage(
    image,
    (-image.naturalWidth * scale) / 2,
    (-image.naturalHeight * scale) / 2,
    image.naturalWidth * scale,
    image.naturalHeight * scale,
  );
  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("photo_render_failed")),
      "image/webp",
      0.92,
    ),
  );
}
