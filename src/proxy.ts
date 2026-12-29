import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { site } from "@/content/site";
import { isLocale, localeCookie, matchLocale } from "@/i18n/config";
import { normalizePath } from "@/modules/analytics/server/address";
import { recordEvent } from "@/modules/analytics/server/analytics";
import { recordRobot } from "@/modules/analytics/server/robots";
import { externalRedirect, shortlinkRedirect } from "@/modules/analytics/server/redirect";

const outbound: Record<string, string> = { "/youtube": site.channel, "/subscribe": site.subscribe };
const sections = ["/method", "/videos", "/services", "/about"];

/** Sends URLs without a language prefix to the visitor's language. */
export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname, search } = request.nextUrl;
  const path = normalizePath(pathname);

  // Crawlers ask for these files; they are served as usual.
  if (path === "/robots.txt" || path === "/sitemap.xml") {
    event.waitUntil(recordRobot(request.headers, pathname, search));
    return;
  }

  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 1) {
    const redirect = await shortlinkRedirect(request, event, parts[0].toLowerCase());
    if (redirect) return redirect;
  }
  // An added domain serves short links and nothing else.
  const elsewhere = await externalRedirect(request);
  if (elsewhere) return elsewhere;

  // These leave the site, so the visit has to be counted here.
  if (outbound[path]) {
    event.waitUntil(recordEvent(request.headers, "view", { path, query: search }));
    event.waitUntil(recordRobot(request.headers, pathname, search));
    return NextResponse.redirect(outbound[path], 307);
  }

  const first = pathname.split("/")[1];
  if (isLocale(first)) {
    // /es/dashboard and /en/dashboard open the dashboard in that language. It is not part of the statistics.
    if (path === "/dashboard" || path.startsWith("/dashboard/")) {
      const url = request.nextUrl.clone();
      url.pathname = pathname.slice(first.length + 1);
      const response = NextResponse.redirect(url);
      response.cookies.set(localeCookie, first, { path: "/", maxAge: 31_536_000, sameSite: "lax" });
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    }
    event.waitUntil(recordRobot(request.headers, pathname, search));
    if (!sections.includes(path)) return;
    const url = request.nextUrl.clone();
    url.pathname = `/${first}/`;
    return NextResponse.rewrite(url);
  }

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
  // Skip Next.js internals, the API, the dashboard and files with an extension.
  matcher: ["/((?!_next/|api/|dashboard|.*\\..*).*)", "/robots.txt", "/sitemap.xml"],
};
