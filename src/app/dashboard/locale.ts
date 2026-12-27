import { cookies, headers } from "next/headers";
import { isLocale, localeCookie, matchLocale } from "@/i18n/config";

export async function getLocale() {
  const saved = (await cookies()).get(localeCookie)?.value;
  return isLocale(saved) ? saved : matchLocale((await headers()).get("accept-language"));
}
