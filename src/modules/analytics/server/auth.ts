// Server-only access control for the dashboard. One owner, one password (DASHBOARD_PASSWORD).
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "dashboard_session";
const MAX_AGE = 7 * 24 * 60 * 60;
export const MIN_PASSWORD = 12;

export const isPasswordConfigured = () => (process.env.DASHBOARD_PASSWORD?.length ?? 0) >= MIN_PASSWORD;

const hash = (value: string) => createHash("sha256").update(value).digest();
const sign = (expires: string) => createHmac("sha256", hash(`session|${process.env.DASHBOARD_PASSWORD}`)).update(expires).digest("hex");
const same = (a: string, b: string) => timingSafeEqual(hash(a), hash(b));

export async function isSignedIn() {
  if (!isPasswordConfigured()) return false;
  const [expires, signature] = (await cookies()).get(COOKIE)?.value.split(".") ?? [];
  return Boolean(expires && signature && Number(expires) > Date.now() && same(signature, sign(expires)));
}

export async function signIn(password: string) {
  if (!isPasswordConfigured() || !same(password, process.env.DASHBOARD_PASSWORD!)) return false;
  const expires = String(Date.now() + MAX_AGE * 1000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/dashboard",
    maxAge: MAX_AGE,
  });
  return true;
}

export const signOut = async () => void (await cookies()).delete({ name: COOKIE, path: "/dashboard" });
