import type { NextRequest } from "next/server";
import { normalizePath } from "../server/address";
import { allows, contextLinks, currentContext } from "../server/context";
import { getLive } from "../server/report";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const context = await currentContext();
  if (!context) return new Response(null, { status: 401 });
  if (!context.role) return new Response(null, { status: 403 });
  // Addresses are never sent to a group that may not see them.
  const ips = allows(context, "ips");
  const query = request.nextUrl.searchParams;
  const path = query.get("path");
  const param = query.get("param");
  const value = query.get("value");
  const ip = (ips && query.get("ip")) || undefined;
  try {
    // Short link clicks join the page views only when the dashboard asks for it.
    const slugs = request.cookies.get("with_links")?.value === "1" ? (await contextLinks(context)).map((link) => link.slug) : [];
    const live = await getLive({ ip, path: path ? normalizePath(path) : undefined, ...(param && value ? { param, value } : {}) }, context.workspace?.paths,
      { site: true, include: slugs, links: slugs });
    if (!ips) for (const visit of live.latest) visit.ip = "";
    return Response.json(live, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Live statistics error:", error instanceof Error ? error.message : error);
    return new Response(null, { status: 500 });
  }
}
