// Server-only: answers a short link. Called from the website's proxy (middleware).
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { siteUrl } from "../config";
import { recordEvent } from "./analytics";
import { isDatabaseConfigured } from "./db";
import { recordRobot } from "./robots";
import { findShortlink, isExpired, isReserved, isSlug, targetUrl } from "./shortlinks";

/** Redirect of a short link, or nothing when the address is not one. */
export async function shortlinkRedirect(request: NextRequest, event: NextFetchEvent, slug: string) {
  if (!isDatabaseConfigured() || !isSlug(slug) || isReserved(slug)) return;
  try {
    const link = await findShortlink(slug);
    if (!link) return;
    const { pathname, search } = request.nextUrl;
    let target = new URL(link.fallback || "/", siteUrl).toString();
    let status = 302;
    if (!(await isExpired(link))) {
      target = targetUrl(link, request.headers.get("user-agent") ?? "", search);
      status = link.status;
      // The owner's own clicks are not counted, nor those made to try a link from the dashboard.
      if (!request.cookies.has("owner") && !request.cookies.has("skip")) {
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
