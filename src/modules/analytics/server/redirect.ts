// Server-only: answers a short link. Called from the website's proxy (middleware).
import { randomBytes } from "node:crypto";
import { clidParam } from "../shared/conversion";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { siteUrl } from "../config";
import { aliasUtmsOf } from "../shared/link-url";
import { recordEvent } from "./analytics";
import { isDatabaseConfigured } from "./db";
import { requestDomain } from "./domains";
import { recordRobot } from "./robots";
import { findByAddress, isExpired, isReserved, isSlug, targetUrl } from "./shortlinks";

/** Redirect of a short link, or nothing when the address is not one. */
export async function shortlinkRedirect(request: NextRequest, event: NextFetchEvent, slug: string) {
  if (!isDatabaseConfigured() || !isSlug(slug) || isReserved(slug)) return;
  try {
    const link = await findByAddress(slug);
    if (!link) return;
    const { pathname, search } = request.nextUrl;
    let target = new URL(link.fallback || "/", siteUrl).toString();
    let status = 302;
    if (!(await isExpired(link))) {
      const aliasUtms = link.slug === slug ? "" : aliasUtmsOf(link)[slug];
      target = targetUrl(link, request.headers.get("user-agent") ?? "", search, aliasUtms);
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
        // Only counted clicks carry an identifier; the address recorded is the one without it.
        let clid = "";
        if (link.track) {
          clid = randomBytes(16).toString("hex");
          const tracked = new URL(target);
          tracked.searchParams.set(clidParam, clid);
          target = tracked.toString();
        }
        const domain = await requestDomain(request.headers);
        event.waitUntil(recordEvent(request.headers, "click", { path: `/${link.slug}`, slug: link.slug, alias: link.slug === slug ? "" : slug, referrer, query, clid, domain }));
      }
    }
    // Aliases are counted as the link itself.
    event.waitUntil(recordRobot(request.headers, link.slug === slug ? pathname : `/${link.slug}`, search));
    const response = NextResponse.redirect(target, status);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("Short link error:", error instanceof Error ? error.message : error);
  }
}

/** What an added domain answers to anything that is not a short link: the same address on the website. */
export async function externalRedirect(request: NextRequest) {
  if (!isDatabaseConfigured()) return;
  try {
    if (!(await requestDomain(request.headers))) return;
    const { pathname, search } = request.nextUrl;
    const response = NextResponse.redirect(new URL(`${pathname}${search}`, siteUrl), 302);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("Domain error:", error instanceof Error ? error.message : error);
  }
}
