import type { NextRequest } from "next/server";
import { contextLink, currentContext } from "../server/context";
import { checkUrl } from "../server/check";
import { targetUrl } from "../server/shortlinks";

export const dynamic = "force-dynamic";

/** Takes the name of a saved link, never an address, so it cannot be used to reach anything else. */
export async function GET(request: NextRequest) {
  const context = await currentContext();
  if (!context) return new Response(null, { status: 401 });
  const link = await contextLink(context, request.nextUrl.searchParams.get("slug") ?? "");
  if (!link) return new Response(null, { status: 404 });
  return Response.json(await checkUrl(targetUrl(link)), { headers: { "Cache-Control": "private, no-store" } });
}
