"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { recordAccess } from "../server/access";
import { normalizePath } from "../server/address";
import { changeOwnPassword, currentAccount, isAllowed, MIN_PASSWORD, signIn, signOut } from "../server/auth";
import { createUser, deleteUser, findUser, isUsername, updateUser } from "../server/users";
import { isRole } from "../shared/roles";
import { clientIp, createLimiter } from "../server/rate-limit";
import { deleteStatistics } from "../server/report";
import { deleteShortlink, resetShortlink, setShortlinkEnabled, findShortlink, isDestination, isReserved, isSlug, randomSlug, redirectTypes, saveShortlink } from "../server/shortlinks";

const tooManyFromIp = createLimiter(5, 15 * 60 * 1000);
// The IP header can be forged, so failed attempts are also capped globally.
const tooManyOverall = createLimiter(30, 15 * 60 * 1000);
// Its own count: changing a password must not use up the sign-in attempts.
const tooManyChanges = createLimiter(8, 15 * 60 * 1000);

export async function login(form: FormData) {
  const request = await headers();
  if (tooManyFromIp(clientIp(request)) || tooManyOverall("all")) {
    await recordAccess(request, "locked");
    redirect("/dashboard/?error=locked");
  }
  const username = String(form.get("username") ?? "").trim().toLowerCase().slice(0, 40);
  const account = await signIn(username, String(form.get("password") ?? "").slice(0, 200));
  if (!account) {
    await recordAccess(request, "wrong", username);
    redirect("/dashboard/?error=password");
  }
  await recordAccess(request, "ok", account.name);
  redirect("/dashboard/");
}

export async function logout() {
  await signOut();
  redirect("/dashboard/");
}

export async function removeStatistics(form: FormData) {
  if (!(await isAllowed("edit"))) redirect("/dashboard/");
  const path = String(form.get("path") ?? "");
  // Deleting everything must be asked for explicitly, never by a missing field.
  if (path) await deleteStatistics(normalizePath(path));
  else if (form.get("all") === "yes" && (await isAllowed("purge"))) await deleteStatistics();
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
  if (!(await isAllowed("edit"))) redirect("/dashboard/");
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
  if (!(await isAllowed("edit"))) redirect("/dashboard/");
  await deleteShortlink(String(form.get("slug") ?? ""));
  redirect("/dashboard/?view=links");
}

export async function toggleLink(form: FormData) {
  if (!(await isAllowed("edit"))) redirect("/dashboard/");
  await setShortlinkEnabled(String(form.get("slug") ?? ""), form.get("enabled") === "1");
  redirect("/dashboard/?view=links");
}

export async function resetLink(form: FormData) {
  if (!(await isAllowed("edit"))) redirect("/dashboard/");
  await resetShortlink(String(form.get("slug") ?? ""));
  redirect("/dashboard/?view=links");
}

export async function addUser(form: FormData) {
  if (!(await isAllowed("users"))) redirect("/dashboard/");
  const username = String(form.get("username") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const role = String(form.get("role") ?? "");
  if (!isUsername(username) || password.length < MIN_PASSWORD || password.length > 200 || !isRole(role)) redirect("/dashboard/?view=config&error=invalid");
  if (await findUser(username)) redirect("/dashboard/?view=config&error=taken");
  await createUser(username, password, role);
  redirect("/dashboard/?view=config");
}

export async function changeUser(form: FormData) {
  if (!(await isAllowed("users"))) redirect("/dashboard/");
  const username = String(form.get("username") ?? "");
  const password = String(form.get("password") ?? "");
  const role = String(form.get("role") ?? "");
  // The owner is only changed from its own profile.
  if (username === "admin") redirect("/dashboard/?view=config");
  if (!isRole(role) || (password && (password.length < MIN_PASSWORD || password.length > 200))) redirect("/dashboard/?view=config&error=invalid");
  await updateUser(username, role, Boolean(form.get("enabled")), password || undefined);
  redirect("/dashboard/?view=config");
}

export async function removeUser(form: FormData) {
  if (!(await isAllowed("users"))) redirect("/dashboard/");
  const username = String(form.get("username") ?? "");
  if (username !== "admin") await deleteUser(username);
  redirect("/dashboard/?view=config");
}

export async function changePassword(form: FormData) {
  const account = await currentAccount();
  if (!account) redirect("/dashboard/");
  const request = await headers();
  // A session left open must not allow guessing the current password.
  if (tooManyChanges(`${account.name}|${clientIp(request)}`)) redirect("/dashboard/?view=profile&error=locked");
  const password = String(form.get("password") ?? "");
  if (password.length < MIN_PASSWORD || password.length > 200) redirect("/dashboard/?view=profile&error=short");
  if (password !== String(form.get("repeat") ?? "")) redirect("/dashboard/?view=profile&error=repeat");
  if (!(await changeOwnPassword(String(form.get("current") ?? "").slice(0, 200), password))) redirect("/dashboard/?view=profile&error=current");
  redirect("/dashboard/?view=profile&saved=1");
}
