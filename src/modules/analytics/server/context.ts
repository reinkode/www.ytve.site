// Server-only: which workspace the signed-in person is looking at, and what they may do there.
// Every page, action and API takes its limits from here.
import { cookies } from "next/headers";
import { can, type Permission, type Role } from "../shared/roles";
import { currentAccount, type Account } from "./auth";
import { findShortlink, listShortlinks } from "./shortlinks";
import { listWorkspaces, membershipsOf, type Workspace } from "./workspaces";

export const WORKSPACE_COOKIE = "workspace";

export type Context = {
  account: Account;
  /** Undefined in the general view, which covers the whole website. */
  workspace?: Workspace;
  /** Group in what is being looked at; null for someone with no workspace yet. */
  role: Role | null;
  /** Workspaces this person may switch to. */
  choices: Workspace[];
  general: boolean;
};

export async function currentContext(): Promise<Context | null> {
  const account = await currentAccount();
  if (!account) return null;
  const all = await listWorkspaces();
  const mine = account.name ? await membershipsOf(account.name) : [];
  const choices = account.role === "admin" ? all : all.filter((w) => mine.some((m) => m.workspace === w.id));
  const general = account.role !== "none";
  const chosen = (await cookies()).get(WORKSPACE_COOKIE)?.value;
  const workspace = choices.find((w) => w.id === chosen) ?? (general ? undefined : choices[0]);
  let role: Role | null = account.role === "none" ? null : account.role;
  if (workspace && account.role !== "admin") role = mine.find((m) => m.workspace === workspace.id)?.role ?? null;
  return { account, workspace, role, choices, general };
}

export const allows = (context: Context, permission: Permission) => Boolean(context.role && can(context.role, permission));

/** For what belongs to the whole website: users, workspaces, the access log, deleting statistics. */
export const allowsGenerally = (context: Context, permission: Permission) => context.account.role !== "none" && can(context.account.role, permission);

/** Whether someone may manage the members of a workspace. */
export async function manages(account: Account, workspace: string) {
  if (account.role === "admin") return true;
  return Boolean(account.name) && (await membershipsOf(account.name)).some((m) => m.workspace === workspace && m.role === "admin");
}

const inContext = (context: Context, link: { workspace: string }) => Boolean(context.role) && (!context.workspace || link.workspace === context.workspace.id);

export const contextLinks = async (context: Context) => (await listShortlinks()).filter((link) => inContext(context, link));

export async function contextLink(context: Context, slug: string) {
  const link = await findShortlink(slug);
  return link && inContext(context, link) ? link : undefined;
}
