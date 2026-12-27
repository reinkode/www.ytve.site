// Server-only users of the dashboard. "admin" is the owner: it only has a row once its password has been
// changed from the profile (see auth.ts).
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { isRole, type GlobalRole } from "../shared/roles";
import { db } from "./db";

export type User = { username: string; password: string; role: GlobalRole; enabled: number; created_at: string; envcheck: string };

/** "admin" is the owner's own name, so nobody else can take, change or delete it. */
export const isUsername = (value: string) => /^[a-z0-9][a-z0-9_-]{2,39}$/.test(value) && value !== "admin";

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => scrypt(password, salt, 32, (error, key) => (error ? reject(error) : resolve(key))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

export async function matchesPassword(password: string, stored: string) {
  const [salt, key] = stored.split(":");
  const derived = await derive(password, Buffer.from(salt ?? "", "hex"));
  const expected = Buffer.from(key ?? "", "hex");
  return expected.length === derived.length && timingSafeEqual(derived, expected);
}

const parse = (row: object) => {
  const user = { ...row } as User;
  return { ...user, role: isRole(user.role) ? user.role : "none", enabled: Number(user.enabled) } as User;
};

export const listUsers = async () => (await db("SELECT * FROM users WHERE username <> 'admin' ORDER BY username")).map(parse);

export async function findUser(username: string) {
  const [row] = await db("SELECT * FROM users WHERE username = ?", [username]);
  return row ? parse(row) : undefined;
}

export const createUser = async (username: string, password: string, role: GlobalRole) =>
  db("INSERT INTO users (username, password, role, enabled, created_at) VALUES (?, ?, ?, 1, ?)", [username, await hashPassword(password), role, new Date().toISOString()]);

export async function updateUser(username: string, role: GlobalRole, enabled: boolean, password?: string) {
  await db("UPDATE users SET role = ?, enabled = ? WHERE username = ?", [role, enabled ? 1 : 0, username]);
  if (password) await db("UPDATE users SET password = ? WHERE username = ?", [await hashPassword(password), username]);
}

export const deleteUser = (username: string) => db("DELETE FROM users WHERE username = ?", [username]);

export async function setPassword(username: string, password: string) {
  await db("UPDATE users SET password = ? WHERE username = ?", [await hashPassword(password), username]);
}

/** Remembers which DASHBOARD_PASSWORD was in use: setting a new one in the hosting takes over again. */
export async function setOwnerPassword(password: string, environment: string) {
  const values = [await hashPassword(password), await hashPassword(environment)];
  await deleteUser("admin");
  await db("INSERT INTO users (username, password, envcheck, role, enabled, created_at) VALUES ('admin', ?, ?, 'admin', 1, ?)", [...values, new Date().toISOString()]);
}
