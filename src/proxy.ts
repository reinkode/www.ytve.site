import { NextResponse, type NextRequest } from "next/server";
import { isLocale, localeCookie, matchLocale } from "@/i18n/config";

/** Sends URLs without a language prefix to the visitor's language. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isLocale(pathname.split("/")[1])) return;

  const saved = request.cookies.get(localeCookie)?.value;
  const locale = isLocale(saved) ? saved : matchLocale(request.headers.get("accept-language"));

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname}`;
  const response = NextResponse.redirect(url);
  // The target depends on the visitor, so it must never be cached.
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Vary", "Accept-Language, Cookie");
  return response;
}

export const config = {
  // Skip Next.js internals, the API, short links, the dashboard and files with an extension.
  matcher: ["/((?!_next/|api/|go/|dashboard|.*\\..*).*)"],
};
