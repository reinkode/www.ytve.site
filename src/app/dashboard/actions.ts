"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isSignedIn, signIn, signOut } from "@/lib/auth";
import { clean } from "@/lib/analytics";
import { createLink, deleteLink, findLink, isDestination, isSlug } from "@/lib/links";
import { clientIp, createLimiter } from "@/lib/rate-limit";

const tooManyFromIp = createLimiter(5, 15 * 60 * 1000);
// The IP header can be forged, so failed attempts are also capped globally.
const tooManyOverall = createLimiter(30, 15 * 60 * 1000);

export async function login(form: FormData) {
  if (tooManyFromIp(clientIp(await headers())) || tooManyOverall("all")) redirect("/dashboard/?error=locked");
  if (!(await signIn(String(form.get("password") ?? "")))) redirect("/dashboard/?error=password");
  redirect("/dashboard/");
}

export async function logout() {
  await signOut();
  redirect("/dashboard/");
}

export async function addLink(form: FormData) {
  if (!(await isSignedIn())) redirect("/dashboard/");
  const field = (name: string) => clean(form.get(name));
  const link = {
    slug: field("slug").toLowerCase(),
    destination: clean(form.get("destination"), 1001),
    source: field("source"),
    medium: field("medium"),
    campaign: field("campaign"),
    term: field("term"),
    content: field("content"),
  };
  if (!isSlug(link.slug) || !isDestination(link.destination) || !link.source) redirect("/dashboard/?error=invalid#links");
  if (await findLink(link.slug)) redirect("/dashboard/?error=taken#links");
  await createLink(link);
  redirect("/dashboard/#links");
}

export async function removeLink(form: FormData) {
  if (!(await isSignedIn())) redirect("/dashboard/");
  await deleteLink(String(form.get("slug") ?? ""));
  redirect("/dashboard/#links");
}
