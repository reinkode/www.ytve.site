// Asked through an added domain by the dashboard's check: who answers there, and under which name.
import { NextResponse, type NextRequest } from "next/server";
import { siteHost } from "../config";
import { requestDomain } from "../server/domains";

export async function GET(request: NextRequest) {
  const domain = await requestDomain(request.headers).catch(() => "");
  // The dashboard asks from the website's own address, so the answer must be readable from there.
  return NextResponse.json({ app: siteHost, domain }, { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" } });
}
