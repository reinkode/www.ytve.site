"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { recordAccess } from "../server/access";
import { normalizePath } from "../server/address";
import { changeOwnPassword, currentAccount, MIN_PASSWORD, signIn, signOut } from "../server/auth";
import { createUser, deleteUser, findUser, isUsername, setPassword, updateUser } from "../server/users";
import { allows, allowsGenerally, contextLink, currentContext, manages, contextLinks } from "../server/context";
import { cleanPaths, createWorkspace, deleteWorkspace, listWorkspaces, membershipsOf, removeMember, removeMemberships, setMember, updateWorkspace } from "../server/workspaces";
import { isRole, type GlobalRole } from "../shared/roles";
import { clientIp, createLimiter } from "../server/rate-limit";
import { deleteAddress, deleteStatistics } from "../server/report";
import { deleteShortlink, resetShortlink, setShortlinkEnabled, findByAddress, renameShortlink, isDestination, isReserved, isSlug, randomSlug, redirectTypes, saveShortlink } from "../server/shortlinks";
import { figuresChanged } from "../server/changed";
import { aliasesOf, maxAliases, utmFields } from "../shared/link-url";
import { addDomain, cleanDomain, listDomains, removeDomain } from "../server/domains";
import { canAlias, removeAlias, removeDns } from "../server/hostinger";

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
  const context = await currentContext();
  // Statistics belong to the whole website: they are not deleted from inside a workspace.
  if (!context || context.workspace || !allowsGenerally(context, "edit")) redirect("/dashboard/");
  const path = String(form.get("path") ?? "");
  // Deleting everything must be asked for explicitly, never by a missing field.
  const what = String(form.get("all") ?? "");
  if (path) await deleteAddress(normalizePath(path));
  else if ((what === "site" || what === "links" || what === "all") && allowsGenerally(context, "purge")) {
    await deleteStatistics(what, (await contextLinks(context)).map((link) => link.slug));
  }
  figuresChanged();
  redirect(what === "links" ? "/dashboard/?view=links&deleted=1" : "/dashboard/?deleted=1");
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

/** The link named by the form, only when the signed-in person may change it where they are. */
async function editable(slug: string) {
  const context = await currentContext();
  if (!context || !allows(context, "edit") || !(await contextLink(context, slug))) redirect("/dashboard/?view=links");
  return slug;
}

export async function saveLink(form: FormData) {
  const context = await currentContext();
  if (!context || !allows(context, "edit")) redirect("/dashboard/");
  const field = (name: string, max = 100) => String(form.get(name) ?? "").trim().slice(0, max);
  const existing = field("existing", 64);
  const old = existing ? await contextLink(context, existing) : undefined;
  if (existing && !old) redirect("/dashboard/?view=links");
  const slug = field("slug", 65).toLowerCase() || old?.slug || randomSlug();
  const aliases = [...new Set(form.getAll("alias").map((value) => String(value).trim().toLowerCase()).filter(Boolean))].filter((alias) => alias !== slug);
  // The tags of each alias come in the same order as the aliases.
  const typed = form.getAll("alias").map((value) => String(value).trim().toLowerCase());
  const tags = Object.fromEntries(utmFields.map((f) => [f, form.getAll(`alias_utm_${f}`).map((value) => String(value).trim().slice(0, 100))]));
  const aliasUtms = Object.fromEntries(typed.flatMap((name, index) => {
    const own = new URLSearchParams(utmFields.flatMap((f) => (tags[f][index] ? [[`utm_${f}`, tags[f][index]]] : []))).toString();
    return own && aliases.includes(name) ? [[name, own]] : [];
  }));
  const addresses = { destination: field("destination", 1001), ios: field("ios", 1001), android: field("android", 1001), fallback: field("fallback", 1001) };
  const back = (error: string) => `/dashboard/?view=links&error=${error}${old ? `&edit=${old.slug}` : ""}`;
  if (![slug, ...aliases].every(isSlug) || aliases.length > maxAliases || !addresses.destination || Object.values(addresses).some((value) => value && !isDestination(value))) redirect(back("invalid"));
  const had = old ? [old.slug, ...aliasesOf(old)] : [];
  for (const name of [slug, ...aliases].filter((value) => !had.includes(value))) {
    if (isReserved(name)) redirect(back("reserved"));
    const other = await findByAddress(name);
    if (other && other.slug !== old?.slug) redirect(back("taken"));
  }
  const status = Number(field("status"));
  const domain = field("domain", 253);
  const known = await listDomains();
  if (old && slug !== old.slug) await renameShortlink(old.slug, slug, aliases.includes(old.slug));
  await saveShortlink(
    {
      ...addresses, slug, domain: known.includes(domain) ? domain : "", aliases: aliases.join(","), alias_utms: Object.keys(aliasUtms).length ? JSON.stringify(aliasUtms) : "", workspace: old?.workspace ?? context.workspace?.id ?? "", title: field("title", 150), description: field("description", 500), folder: field("folder", 80),
      tags: [...new Set(field("tags", 300).split(",").map((tag) => tag.trim().toLowerCase().slice(0, 30)).filter(Boolean))].slice(0, 10).join(","),
      params: cleanParams(field("params", 4000)),
      source: field("source"), medium: field("medium"), campaign: field("campaign"), term: field("term"), content: field("content"),
      expires: /^\d{4}-\d{2}-\d{2}$/.test(field("expires")) ? field("expires") : "",
      max_clicks: Math.min(Math.max(0, Math.floor(Number(field("max_clicks")) || 0)), 1_000_000_000),
      status: redirectTypes.find((value) => value === status) ?? 302,
      enabled: form.get("enabled") ? 1 : 0,
      track: form.get("track") ? 1 : 0,
      created_at: old?.created_at ?? new Date().toISOString(),
    },
    Boolean(old),
  );
  redirect("/dashboard/?view=links");
}

/** Domains serve the whole website's links: they are handled outside any workspace. */
async function domainEditor() {
  const context = await currentContext();
  if (!context || context.workspace || !allowsGenerally(context, "edit")) redirect("/dashboard/");
}

export async function saveDomain(form: FormData) {
  await domainEditor();
  const name = cleanDomain(String(form.get("domain") ?? "").slice(0, 300));
  if (!name) redirect("/dashboard/?view=domains&error=domain");
  await addDomain(name);
  redirect(`/dashboard/?view=domains&domain=${encodeURIComponent(name)}`);
}

export async function dropDomain(form: FormData) {
  await domainEditor();
  const name = String(form.get("domain") ?? "");
  // Only a domain added here: its alias at the hosting goes with it.
  const registered = canAlias() && (await listDomains()).includes(name);
  const report = (error: unknown) => console.error("Domain removal error:", error instanceof Error ? error.message : error);
  let records: string[] = [];
  if (registered) {
    await removeAlias(name).catch(report);
    // Fails when the DNS is kept somewhere else: the screen then says which record to delete by hand.
    records = await removeDns(name).catch((error) => (report(error), []));
  }
  await removeDomain(name);
  redirect(`/dashboard/?${new URLSearchParams({ view: "domains", removed: name, records: records.join(", ") })}`);
}

export async function removeLink(form: FormData) {
  await deleteShortlink(await editable(String(form.get("slug") ?? "")));
  figuresChanged();
  redirect("/dashboard/?view=links");
}

export async function toggleLink(form: FormData) {
  await setShortlinkEnabled(await editable(String(form.get("slug") ?? "")), form.get("enabled") === "1");
  redirect("/dashboard/?view=links");
}

export async function resetLink(form: FormData) {
  await resetShortlink(await editable(String(form.get("slug") ?? "")));
  // No redirect: the view being looked at is drawn again, with its period and chosen link.
  figuresChanged();
}

const isGlobalRole = (value: string): value is GlobalRole => value === "none" || isRole(value);

/** Users and workspaces are only handled by the website's administrators. */
async function administrator() {
  const context = await currentContext();
  if (!context || !allowsGenerally(context, "users")) redirect("/dashboard/");
}

export async function addUser(form: FormData) {
  await administrator();
  const username = String(form.get("username") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const role = String(form.get("role") ?? "");
  if (!isUsername(username) || password.length < MIN_PASSWORD || password.length > 200 || !isGlobalRole(role)) redirect("/dashboard/?view=config&error=invalid");
  if (await findUser(username)) redirect("/dashboard/?view=config&error=taken");
  await createUser(username, password, role);
  redirect("/dashboard/?view=config");
}

export async function changeUser(form: FormData) {
  await administrator();
  const username = String(form.get("username") ?? "");
  const password = String(form.get("password") ?? "");
  const role = String(form.get("role") ?? "");
  // The owner is only changed from its own profile.
  if (username === "admin") redirect("/dashboard/?view=config");
  if (!isGlobalRole(role) || (password && (password.length < MIN_PASSWORD || password.length > 200))) redirect("/dashboard/?view=config&error=invalid");
  await updateUser(username, role, Boolean(form.get("enabled")), password || undefined);
  redirect("/dashboard/?view=config");
}

export async function removeUser(form: FormData) {
  await administrator();
  const username = String(form.get("username") ?? "");
  if (username !== "admin") {
    await removeMemberships(username);
    await deleteUser(username);
  }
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

export async function saveWorkspace(form: FormData) {
  await administrator();
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  if (!name) redirect("/dashboard/?view=config&error=name");
  const paths = cleanPaths(String(form.get("paths") ?? "").slice(0, 2000));
  if (!id) await createWorkspace(name, paths);
  else if ((await listWorkspaces()).some((w) => w.id === id)) await updateWorkspace(id, name, paths);
  redirect("/dashboard/?view=config");
}

export async function removeWorkspace(form: FormData) {
  await administrator();
  await deleteWorkspace(String(form.get("id") ?? ""));
  redirect("/dashboard/?view=config");
}

/** The workspace and user named by the form, for someone who manages that workspace. */
async function membership(form: FormData) {
  const account = await currentAccount();
  const workspace = String(form.get("workspace") ?? "");
  if (!account || !(await manages(account, workspace)) || !(await listWorkspaces()).some((w) => w.id === workspace)) redirect("/dashboard/");
  const username = String(form.get("username") ?? "").trim().toLowerCase().slice(0, 40);
  const role = String(form.get("role") ?? "");
  const password = String(form.get("password") ?? "");
  return { workspace, username, role, password };
}

const badPassword = (password: string) => password.length < MIN_PASSWORD || password.length > 200;

export async function addMember(form: FormData) {
  const { workspace, username, role, password } = await membership(form);
  if (!isRole(role) || !isUsername(username)) redirect("/dashboard/?view=config&error=invalid");
  if (form.get("create")) {
    if (badPassword(password)) redirect("/dashboard/?view=config&error=invalid");
    if (await findUser(username)) redirect("/dashboard/?view=config&error=taken");
    await createUser(username, password, "none");
  } else if (!(await findUser(username))) redirect("/dashboard/?view=config&error=nouser");
  await setMember(workspace, username, role);
  redirect("/dashboard/?view=config");
}

export async function changeMember(form: FormData) {
  const { workspace, username, role, password } = await membership(form);
  const spaces = await membershipsOf(username);
  if (!isRole(role) || !spaces.some((m) => m.workspace === workspace)) redirect("/dashboard/?view=config");
  if (password) {
    // Only for an account with no access anywhere else; otherwise it would open other businesses.
    const user = await findUser(username);
    if (badPassword(password) || user?.role !== "none" || spaces.length !== 1) redirect("/dashboard/?view=config&error=invalid");
    await setPassword(username, password);
  }
  await setMember(workspace, username, role);
  redirect("/dashboard/?view=config");
}

export async function takeMember(form: FormData) {
  const { workspace, username } = await membership(form);
  await removeMember(workspace, username);
  redirect("/dashboard/?view=config");
}
