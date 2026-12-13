import { NextResponse, type NextRequest } from "next/server";
import { locales } from "@/lib/i18n/locales";
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.delete("x-buzzup-locale");
  const lang = request.nextUrl.searchParams.get("lang");
  if (locales.some((l) => l.code === lang))
    headers.set("x-buzzup-locale", lang!);
  return NextResponse.next({ request: { headers } });
}
export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|brand/).*)"],
};
