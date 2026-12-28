import type { NextRequest } from "next/server";
import { siteUrl } from "../config";
import { pageTitle } from "../server/check";
import { allows, currentContext } from "../server/context";

export const dynamic = "force-dynamic";

/** The title of a destination being typed, for those who may create links. */
export async function GET(request: NextRequest) {
  const context = await currentContext();
  if (!context) return new Response(null, { status: 401 });
  if (!allows(context, "edit")) return new Response(null, { status: 403 });
  let url: URL;
  try {
    url = new URL((request.nextUrl.searchParams.get("url") ?? "").slice(0, 1000), siteUrl);
  } catch {
    return Response.json({ title: "" });
  }
  return Response.json({ title: await pageTitle(url) }, { headers: { "Cache-Control": "private, no-store" } });
}
