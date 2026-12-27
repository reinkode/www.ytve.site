// Server-only access control. The owner is the user "admin" (or an empty user) and always an administrator.
// Its password is DASHBOARD_PASSWORD until it is changed from the profile. Other users are in the database.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { can, type Permission, type Role } from "../shared/roles";
import { findUser, hashPassword, matchesPassword, setOwnerPassword, setPassword } from "./users";

const COOKIE = "dashboard_session";
// The longest a browser keeps a cookie. It is renewed on each visit, so it only ends by signing out.
const MAX_AGE = 400 * 24 * 60 * 60;
export const MIN_PASSWORD = 12;

/** The owner has an empty name. */
export type Account = { name: string; role: Role };

export const isPasswordConfigured = () => (process.env.DASHBOARD_PASSWORD?.length ?? 0) >= MIN_PASSWORD;

const hash = (value: string) => createHash("sha256").update(value).digest();
// The stored password is part of the signature, so changing it closes that user's sessions.
const sign = (name: string, expires: string, stored: string) =>
  createHmac("sha256", hash(`session|${process.env.DASHBOARD_PASSWORD}`)).update(`${name}|${expires}|${stored}`).digest("hex");
const same = (a: string, b: string) => timingSafeEqual(hash(a), hash(b));

const checked = new Map<string, Promise<boolean>>();

/** The owner's own password, or "" while DASHBOARD_PASSWORD is the one to use. */
async function ownerPassword() {
  const row = await findUser("admin");
  if (!row) return "";
  // Comparing is deliberately slow, so the answer is kept while both values stay the same.
  const key = `${row.envcheck}|${hash(process.env.DASHBOARD_PASSWORD!).toString("hex")}`;
  if (!checked.has(key)) checked.set(key, matchesPassword(process.env.DASHBOARD_PASSWORD!, row.envcheck));
  return (await checked.get(key)) ? row.password : "";
}

const isOwnerPassword = async (password: string, stored: string) => (stored ? matchesPassword(password, stored) : same(password, process.env.DASHBOARD_PASSWORD!));

async function session() {
  if (!isPasswordConfigured()) return null;
  const parts = (await cookies()).get(COOKIE)?.value.split(".") ?? [];
  if (parts.length !== 3) return null;
  const [name, expires, signature] = parts;
  if (!(Number(expires) > Date.now())) return null;
  // Read from the database every time: disabling a user takes effect at once.
  const user = name ? await findUser(name) : undefined;
  if (name && !user?.enabled) return null;
  const stored = user ? user.password : await ownerPassword();
  if (!same(signature, sign(name, expires, stored))) return null;
  return { name, role: user?.role ?? ("admin" as Role), stored };
}

export async function currentAccount(): Promise<Account | null> {
  const found = await session();
  return found && { name: found.name, role: found.role };
}

export const isSignedIn = async () => Boolean(await currentAccount());

export async function isAllowed(permission: Permission) {
  const account = await currentAccount();
  return Boolean(account && can(account.role, permission));
}

async function start(name: string, stored: string) {
  const expires = String(Date.now() + MAX_AGE * 1000);
  (await cookies()).set(COOKIE, `${name}.${expires}.${sign(name, expires, stored)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // "lax" keeps the session when the dashboard is opened from a link elsewhere.
    sameSite: "lax",
    path: "/dashboard",
    maxAge: MAX_AGE,
  });
}

// Checked for unknown users too, so the answer takes the same time.
let decoy: Promise<string> | undefined;

export async function signIn(username: string, password: string): Promise<Account | null> {
  if (!isPasswordConfigured()) return null;
  if (!username || username === "admin") {
    const stored = await ownerPassword();
    if (!(await isOwnerPassword(password, stored))) return null;
    await start("", stored);
    return { name: "", role: "admin" };
  }
  const user = await findUser(username);
  const right = await matchesPassword(password, user?.password ?? (await (decoy ??= hashPassword("decoy"))));
  if (!user?.enabled || !right) return null;
  await start(user.username, user.password);
  return { name: user.username, role: user.role };
}

/** Changes the password of whoever is signed in, who must know the current one. */
export async function changeOwnPassword(current: string, next: string) {
  const found = await session();
  if (!found) return false;
  if (found.name) {
    if (!(await matchesPassword(current, found.stored))) return false;
    await setPassword(found.name, next);
    await start(found.name, (await findUser(found.name))!.password);
  } else {
    if (!(await isOwnerPassword(current, found.stored))) return false;
    await setOwnerPassword(next, process.env.DASHBOARD_PASSWORD!);
    await start("", await ownerPassword());
  }
  return true;
}

export async function renewSession() {
  const found = await session();
  if (found) await start(found.name, found.stored);
  return Boolean(found);
}

export const signOut = async () => void (await cookies()).delete({ name: COOKIE, path: "/dashboard" });
