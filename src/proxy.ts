import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { site } from "@/content/site";
import { isLocale, localeCookie, matchLocale } from "@/i18n/config";
import { normalizePath } from "@/lib/address";
import { isDatabaseConfigured } from "@/lib/db";
import { recordEvent } from "@/lib/analytics";
import { recordRobot } from "@/lib/robots";
import { findShortlink, isExpired, isReserved, isSlug, targetUrl } from "@/lib/shortlinks";

const outbound: Record<string, string> = { "/youtube": site.channel, "/subscribe": site.subscribe };
const sections = ["/method", "/videos", "/services", "/about"];

/** Sends URLs without a language prefix to the visitor's language. */
/** Redirect of a short link, or nothing when the address is not one. */
async function shortlink(request: NextRequest, event: NextFetchEvent, slug: string) {
  if (!isDatabaseConfigured() || !isSlug(slug) || isReserved(slug)) return;
  try {
    const link = await findShortlink(slug);
    if (!link) return;
    const { pathname, search } = request.nextUrl;
    let target = new URL(link.fallback || "/", site.url).toString();
    let status = 302;
    if (!(await isExpired(link))) {
      target = targetUrl(link, request.headers.get("user-agent") ?? "", search);
      status = link.status;
      // The owner's own clicks are not counted.
      if (!request.cookies.has("owner")) {
        const query = new URL(target).search;
        let referrer = "";
        try {
          referrer = new URL(request.headers.get("referer") ?? "").hostname.replace(/^www\./, "");
        } catch {
          // No referrer.
        }
        event.waitUntil(recordEvent(request.headers, "click", { path: `/${slug}`, slug, referrer, query }));
      }
    }
    event.waitUntil(recordRobot(request.headers, pathname, search));
    const response = NextResponse.redirect(target, status);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("Short link error:", error instanceof Error ? error.message : error);
  }
}

export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname, search } = request.nextUrl;
  const path = normalizePath(pathname);

  // Crawlers ask for these files; they are served as usual.
  if (path === "/robots.txt" || path === "/sitemap.xml") {
    event.waitUntil(recordRobot(request.headers, pathname, search));
    return;
  }

  // These leave the site, so the visit has to be counted here.
  if (outbound[path]) {
    event.waitUntil(recordEvent(request.headers, "view", { path, query: search }));
    event.waitUntil(recordRobot(request.headers, pathname, search));
    return NextResponse.redirect(outbound[path], 307);
  }

  const first = pathname.split("/")[1];
  if (isLocale(first)) {
    event.waitUntil(recordRobot(request.headers, pathname, search));
    if (!sections.includes(path)) return;
    const url = request.nextUrl.clone();
    url.pathname = `/${first}/`;
    return NextResponse.rewrite(url);
  }

  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 1) {
    const redirect = await shortlink(request, event, parts[0].toLowerCase());
    if (redirect) return redirect;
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
