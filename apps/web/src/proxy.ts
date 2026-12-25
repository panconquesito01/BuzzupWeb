import { NextResponse, type NextRequest } from "next/server";
import { forwardVisitor } from "@/lib/forwarding";
import { locales } from "@/lib/i18n/locales";

const development = process.env.NODE_ENV === "development";
function contentPolicy(nonce: string) {
  const giphy = "https://giphy.com https://*.giphy.com";
  return [
    "default-src 'self'",
    // React's development tools need eval; production scripts need the nonce.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    // Components position menus and crops through style attributes.
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${giphy}`,
    `media-src 'self' blob: ${giphy}`,
    `connect-src 'self' blob: ${giphy}${development ? " ws:" : ""}`,
    "font-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  forwardVisitor(request.headers, headers);
  if (request.nextUrl.pathname.startsWith("/api/"))
    return NextResponse.next({ request: { headers } });
  headers.delete("x-buzzup-locale");
  const lang = request.nextUrl.searchParams.get("lang");
  if (locales.some((l) => l.code === lang))
    headers.set("x-buzzup-locale", lang!);
  const policy = contentPolicy(btoa(crypto.randomUUID()));
  // Next.js reads the nonce from this request header and adds it to its scripts.
  headers.set("content-security-policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("content-security-policy", policy);
  return response;
}
export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|brand/).*)",
    // Uploads exceed the size a proxy may buffer; their route forwards the visitor itself.
    "/api/((?!v1/media/uploads).*)",
  ],
};
