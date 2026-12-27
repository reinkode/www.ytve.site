"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { recordAccess } from "../server/access";
import { normalizePath } from "../server/address";
import { isSignedIn, signIn, signOut } from "../server/auth";
import { clientIp, createLimiter } from "../server/rate-limit";
import { deleteStatistics } from "../server/report";
import { deleteShortlink, resetShortlink, setShortlinkEnabled, findShortlink, isDestination, isReserved, isSlug, randomSlug, redirectTypes, saveShortlink } from "../server/shortlinks";

const tooManyFromIp = createLimiter(5, 15 * 60 * 1000);
// The IP header can be forged, so failed attempts are also capped globally.
const tooManyOverall = createLimiter(30, 15 * 60 * 1000);

export async function login(form: FormData) {
  const request = await headers();
  if (tooManyFromIp(clientIp(request)) || tooManyOverall("all")) {
    await recordAccess(request, "locked");
    redirect("/dashboard/?error=locked");
  }
  if (!(await signIn(String(form.get("password") ?? "")))) {
    await recordAccess(request, "wrong");
    redirect("/dashboard/?error=password");
  }
  await recordAccess(request, "ok");
  redirect("/dashboard/");
}

export async function logout() {
  await signOut();
  redirect("/dashboard/");
}

export async function removeStatistics(form: FormData) {
  if (!(await isSignedIn())) redirect("/dashboard/");
  const path = String(form.get("path") ?? "");
  // Deleting everything must be asked for explicitly, never by a missing field.
  if (path) await deleteStatistics(normalizePath(path));
  else if (form.get("all") === "yes") await deleteStatistics();
  redirect("/dashboard/?days=30&deleted=1");
}

/** Up to 20 additional parameters that fit in the column. */
function cleanParams(raw: string) {
  const out = new URLSearchParams();
  for (const [rawKey, value] of [...new URLSearchParams(raw)].slice(0, 20)) {
    const key = rawKey.trim();
    if (!key) continue;
    const next = new URLSearchParams(out);
    next.append(key, value.trim());
    if (next.toString().length > 1000) break;
    out.append(key, value.trim());
  }
  return out.toString();
}

export async function saveLink(form: FormData) {
  if (!(await isSignedIn())) redirect("/dashboard/");
  const field = (name: string, max = 100) => String(form.get(name) ?? "").trim().slice(0, max);
  const existing = field("existing", 64);
  const old = existing ? await findShortlink(existing) : undefined;
  const slug = old?.slug ?? (field("slug", 65).toLowerCase() || randomSlug());
  const addresses = { destination: field("destination", 1001), ios: field("ios", 1001), android: field("android", 1001), fallback: field("fallback", 1001) };
  const back = (error: string) => `/dashboard/?view=links&error=${error}${old ? `&edit=${old.slug}` : ""}`;
  if (!isSlug(slug) || !addresses.destination || Object.values(addresses).some((value) => value && !isDestination(value))) redirect(back("invalid"));
  if (!old && isReserved(slug)) redirect(back("reserved"));
  if (!old && (await findShortlink(slug))) redirect(back("taken"));
  const status = Number(field("status"));
  await saveShortlink(
    {
      ...addresses, slug, title: field("title", 150), folder: field("folder", 80),
      tags: [...new Set(field("tags", 300).split(",").map((tag) => tag.trim().toLowerCase().slice(0, 30)).filter(Boolean))].slice(0, 10).join(","),
      params: cleanParams(field("params", 4000)),
      source: field("source"), medium: field("medium"), campaign: field("campaign"), term: field("term"), content: field("content"),
      expires: /^\d{4}-\d{2}-\d{2}$/.test(field("expires")) ? field("expires") : "",
      max_clicks: Math.min(Math.max(0, Math.floor(Number(field("max_clicks")) || 0)), 1_000_000_000),
      status: redirectTypes.find((value) => value === status) ?? 302,
      enabled: form.get("enabled") ? 1 : 0,
      created_at: old?.created_at ?? new Date().toISOString(),
    },
    Boolean(old),
  );
  redirect("/dashboard/?view=links");
}

export async function removeLink(form: FormData) {
  if (!(await isSignedIn())) redirect("/dashboard/");
  await deleteShortlink(String(form.get("slug") ?? ""));
  redirect("/dashboard/?view=links");
}

export async function toggleLink(form: FormData) {
  if (!(await isSignedIn())) redirect("/dashboard/");
  await setShortlinkEnabled(String(form.get("slug") ?? ""), form.get("enabled") === "1");
  redirect("/dashboard/?view=links");
}

export async function resetLink(form: FormData) {
  if (!(await isSignedIn())) redirect("/dashboard/");
  await resetShortlink(String(form.get("slug") ?? ""));
  redirect("/dashboard/?view=links");
}
