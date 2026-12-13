export type ImageCrop = { x: number; y: number; width: number; height: number };
export async function cropStill(
  file: File,
  crop: ImageCrop,
  cover: boolean,
): Promise<File> {
  const image = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  try {
    const canvas = document.createElement("canvas");
    canvas.width = cover ? 1500 : 512;
    canvas.height = cover ? 500 : 512;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No pudimos preparar la imagen.");
    context.drawImage(
      image,
      crop.x * image.width,
      crop.y * image.height,
      crop.width * image.width,
      crop.height * image.height,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (value) =>
          value ? resolve(value) : reject(new Error("image_processing_failed")),
        "image/webp",
        0.9,
      ),
    );
    return new File([blob], "buzzup-profile.webp", { type: "image/webp" });
  } finally {
    image.close();
  }
}
