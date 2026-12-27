"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { recordAccess } from "@/lib/access";
import { normalizePath } from "@/lib/address";
import { isSignedIn, signIn, signOut } from "@/lib/auth";
import { clientIp, createLimiter } from "@/lib/rate-limit";
import { deleteStatistics } from "@/lib/report";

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
