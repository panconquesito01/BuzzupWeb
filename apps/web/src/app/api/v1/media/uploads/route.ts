// Forward multipart bytes unchanged. Never parse/rebuild files or expose the API origin to clients.
import { forwardVisitor } from "@/lib/forwarding";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const limit = 55 * 1024 * 1024;
  if (Number(request.headers.get("content-length")) > limit)
    return Response.json({ code: "media_too_large" }, { status: 413 });
  if (
    !request.body ||
    !request.headers.get("content-type")?.startsWith("multipart/form-data;")
  )
    return Response.json({ code: "media_invalid" }, { status: 400 });
  const headers = new Headers();
  for (const name of ["content-type", "cookie", "x-csrf-token"])
    if (request.headers.has(name))
      headers.set(name, request.headers.get(name)!);
  forwardVisitor(request.headers, headers);
  let bytes = 0;
  let tooLarge = false;
  const body = request.body.pipeThrough(
    new TransformStream({
      transform(chunk: Uint8Array, controller) {
        bytes += chunk.byteLength;
        if (bytes > limit) {
          tooLarge = true;
          throw new Error("media_too_large");
        }
        controller.enqueue(chunk);
      },
    }),
  );
  try {
    const upstream = await fetch(
      `${process.env.API_ORIGIN ?? "http://127.0.0.1:5124"}/api/v1/media/uploads`,
      {
        method: "POST",
        headers,
        body,
        duplex: "half",
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(150000)]),
        cache: "no-store",
        redirect: "manual",
      } as RequestInit & { duplex: "half" },
    );
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type":
          upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json(
      { code: tooLarge ? "media_too_large" : "media_upload_unavailable" },
      { status: tooLarge ? 413 : 503 },
    );
  }
}
