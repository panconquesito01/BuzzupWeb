"use client";
import Image from "next/image";
export function MotionImage({
  src,
  alt,
  width,
  height,
  className,
  fill = false,
  eager = false,
}: {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  fill?: boolean;
  eager?: boolean;
}) {
  const animated = src.includes("animated=1"),
    poster = src.split("?")[0] + "/poster";
  return (
    <picture
      style={
        fill
          ? {
              position: "absolute",
              inset: 0,
              borderRadius: "inherit",
              overflow: "hidden",
            }
          : undefined
      }
    >
      {animated && (
        <source media="(prefers-reduced-motion: reduce)" srcSet={poster} />
      )}
      <Image
        src={src}
        alt={alt}
        width={fill ? undefined : width}
        height={fill ? undefined : height}
        fill={fill}
        className={className}
        loading={eager ? "eager" : "lazy"}
        unoptimized
      />
    </picture>
  );
}
