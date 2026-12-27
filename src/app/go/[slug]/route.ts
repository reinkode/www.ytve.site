import { NextResponse, type NextRequest } from "next/server";
import { recordEvent } from "@/lib/analytics";
import { site } from "@/content/site";
import { findLink, isSlug, targetUrl } from "@/lib/links";

export const dynamic = "force-dynamic";

/** Tracked short link: counts the click and redirects to the destination with its UTM parameters. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let target = `${site.url}/`;
  try {
    const link = isSlug(slug) ? await findLink(slug) : undefined;
    if (link) {
      target = targetUrl(link);
      await recordEvent(request.headers, "click", { path: `/go/${slug}`, slug, source: link.source, medium: link.medium, campaign: link.campaign });
    }
  } catch (error) {
    console.error("Short link error:", error instanceof Error ? error.message : error);
  }
  const response = NextResponse.redirect(target, 302);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
