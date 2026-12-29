// The only file that knows which website this is. Edit it to reuse the module elsewhere.
import { site } from "@/content/site";

export { isLocale, localeCookie, matchLocale, type Locale } from "@/i18n/config";

/** Public address of the website, without a final slash. */
export const siteUrl = site.url;

/** Shown in front of the short names, e.g. "www.example.com". */
export const siteHost = new URL(site.url).host;

/** Short names that would hide a page or redirect of the website. */
export const reservedSlugs = ["en", "es", "api", "dashboard", "privacy", "videos", "method", "services", "about", "youtube", "subscribe", "home", "q"];

/** Requests made by the hosting itself (here Hostinger and LiteSpeed) are not visitors. */
export const isHostingRobot = (ip: string, params: Record<string, string>) =>
  "lscwp_ctrl" in params || ip.toLowerCase().startsWith("2a02:4780:") || ip === "217.65.157.110";
