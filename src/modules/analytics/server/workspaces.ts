// Server-only workspaces: each business sees its own short links and the pages assigned to it.
import { isRole, type Role } from "../shared/roles";
import { normalizePath } from "./address";
import { db, type Row } from "./db";

export type Workspace = { id: string; name: string; paths: string[]; created_at: string };
export type Member = { workspace: string; username: string; role: Role };

const parse = (row: Row): Workspace => ({ id: String(row.id), name: String(row.name), paths: String(row.paths).split("\n").filter(Boolean), created_at: String(row.created_at) });
const member = (row: Row): Member => {
  const role = String(row.role);
  return { workspace: String(row.workspace), username: String(row.username), role: isRole(role) ? role : "reader" };
};

export const listWorkspaces = async () => (await db("SELECT * FROM workspaces ORDER BY name")).map(parse);

/** One page per line, in the same form as the statistics keep them. */
export const cleanPaths = (raw: string) =>
  [...new Set(raw.split(/[\n,]/).map((line) => line.trim()).filter(Boolean).map(normalizePath))]
    .filter((path) => path !== "/dashboard" && !path.startsWith("/dashboard/"))
    .slice(0, 50);

export async function createWorkspace(name: string, paths: string[]) {
  const base = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "workspace";
  const taken = new Set((await listWorkspaces()).map((w) => w.id));
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  await db("INSERT INTO workspaces (id, name, paths, created_at) VALUES (?, ?, ?, ?)", [id, name, paths.join("\n"), new Date().toISOString()]);
}

export const updateWorkspace = (id: string, name: string, paths: string[]) => db("UPDATE workspaces SET name = ?, paths = ? WHERE id = ?", [name, paths.join("\n"), id]);

/** The links of a deleted workspace are kept, as general links. */
export async function deleteWorkspace(id: string) {
  await db("UPDATE shortlinks SET workspace = '' WHERE workspace = ?", [id]);
  await db("DELETE FROM members WHERE workspace = ?", [id]);
  await db("DELETE FROM workspaces WHERE id = ?", [id]);
}

export const listMembers = async () => (await db("SELECT * FROM members ORDER BY username")).map(member);
export const membershipsOf = async (username: string) => (await db("SELECT * FROM members WHERE username = ?", [username])).map(member);
export const removeMember = (workspace: string, username: string) => db("DELETE FROM members WHERE workspace = ? AND username = ?", [workspace, username]);
export const removeMemberships = (username: string) => db("DELETE FROM members WHERE username = ?", [username]);

export async function setMember(workspace: string, username: string, role: Role) {
  await removeMember(workspace, username);
  await db("INSERT INTO members (workspace, username, role) VALUES (?, ?, ?)", [workspace, username, role]);
}
