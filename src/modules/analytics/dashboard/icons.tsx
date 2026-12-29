"use client";
// Small inline icons, plus site icons (favicons) for known networks and referring domains.
import { useEffect, useRef, useState } from "react";
import { siteHost } from "../config";

const glyphs = {
  avatar: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6M6.3 18a6 6 0 0 1 11.4 0",
  total: "M18 7V4H6l7 8-7 8h12v-3",
  quiz: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  warning: "M12 3 2 20h20L12 3ZM12 9v5M12 17h.01",
  users: "M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 20v-1a4 4 0 0 0-3-3.9M16 4.1a3.5 3.5 0 0 1 0 6.8",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6",
  bell: "M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0",
  play: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M10 8.5l6 3.5-6 3.5Z",
  mail: "M3 6h18v12H3ZM3 7l9 6 9-6",
  percent: "M19 5 5 19M7.5 9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M16.5 18a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3",
  repeat: "M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  direct: "M5 19 19 5M9 5h10v10",
  robot: "M4 8h16v12H4ZM12 8V4M9 13v1M15 13v1M9 17h6",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0",
  megaphone: "M3 10v4h4l10 5V5L7 10ZM20 9a4 4 0 0 1 0 6",
  flag: "M5 21V4h11l-2 4 2 4H5",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4-4",
  layers: "M12 3 3 8l9 5 9-5ZM3 13l9 5 9-5",
  link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
  refresh: "M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5",
  tag: "M3 12V4h8l10 10-8 8ZM7.5 8.5h.01",
  mobile: "M7 3h10v18H7ZM11 18h2",
  tablet: "M5 3h14v18H5ZM11 18h2",
  desktop: "M3 4h18v12H3ZM8 20h8M12 16v4",
  home: "M3 11 12 3l9 8M5 10v10h14V10",
  page: "M6 3h9l4 4v14H6ZM14 3v5h5",
  server: "M4 4h16v6H4ZM4 14h16v6H4ZM8 7h.01M8 17h.01",
  copy: "M9 9h11v11H9ZM5 15H4V4h11v1",
  qr: "M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h3v3h-3ZM20 17v3h-3",
  chart: "M4 20V4M4 20h16M8 20v-6M13 20V9M18 20v-9",
  edit: "M4 20h4L20 8l-4-4L4 16ZM14 6l4 4",
  duplicate: "M8 8h12v12H8ZM16 8V4H4v12h4M14 11v6M11 14h6",
  pause: "M9 5v14M15 5v14",
  start: "M7 4l13 8-13 8Z",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6",
  plus: "M12 5v14M5 12h14",
  chevron: "M9 6l6 6-6 6",
  folder: "M3 6h6l2 3h10v10H3Z",
  check: "M5 13l4 4 10-10",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19 12l2-1-2-4-2 1-2-1-.5-3h-5L9 7 7 8 5 7l-2 4 2 1v2l-2 1 2 4 2-1 2 1 .5 3h5l.5-3 2-1 2 1 2-4-2-1Z",
  exit: "M10 4H4v16h6M16 8l4 4-4 4M8 12h12",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2",
};
export type Glyph = keyof typeof glyphs;

export function Icon({ name, className = "size-4" }: { name: Glyph; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d={glyphs[name]} />
    </svg>
  );
}

/** A site's icon, asked through this website, or the generic one when the site has none. */
function Favicon({ domain, fallback }: { domain: string; fallback: Glyph }) {
  const [failed, setFailed] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // The error may have happened before React was listening.
    if (image.current?.complete && image.current.naturalWidth === 0) setFailed(true);
  }, []);
  if (failed) return <Icon name={fallback} className="size-4 text-muted" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={image} src={`/dashboard/site-icon/?domain=${encodeURIComponent(domain)}`} alt="" width={16} height={16} loading="lazy" referrerPolicy="no-referrer" className="size-4 shrink-0 rounded-sm" onError={() => setFailed(true)} />;
}

/** The icon of the page an address leads to; this website's own is served from here. */
export function SiteIcon({ url }: { url: string }) {
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    // Not a complete address: the generic icon is shown.
  }
  if (!host) return <Icon name="globe" className="size-4 text-muted" />;
  // eslint-disable-next-line @next/next/no-img-element
  if (host === siteHost) return <img src="/icon.png" alt="" width={16} height={16} className="size-4 shrink-0 rounded-sm" />;
  return <Favicon key={host} domain={host} fallback="globe" />;
}

const sites: Record<string, string> = {
  instagram: "www.instagram.com", ig: "www.instagram.com", facebook: "facebook.com", fb: "facebook.com", meta: "facebook.com",
  youtube: "youtube.com", yt: "youtube.com", tiktok: "tiktok.com", twitter: "x.com", x: "x.com", linkedin: "linkedin.com",
  whatsapp: "whatsapp.com", wa: "whatsapp.com", telegram: "telegram.org", google: "google.com", bing: "bing.com",
  reddit: "reddit.com", pinterest: "pinterest.com", brevo: "brevo.com", skool: "skool.com",
};

const robots: Record<string, string> = {
  Google: "google.com", Bing: "bing.com", WhatsApp: "whatsapp.com", "Facebook / Meta": "facebook.com", "X (Twitter)": "x.com",
  Telegram: "telegram.org", LinkedIn: "linkedin.com", OpenAI: "openai.com", Anthropic: "anthropic.com", Apple: "apple.com",
  Yandex: "yandex.com", Ahrefs: "ahrefs.com", Semrush: "semrush.com", PageSpeed: "pagespeed.web.dev", Hosting: "hostinger.com",
};

const browsers: Record<string, string> = {
  Chrome: "chrome.google.com", Firefox: "firefox.com", Safari: "apple.com", Edge: "microsoft.com", Opera: "opera.com", Samsung: "samsung.com",
};

const params: Record<string, string> = {
  fbclid: "facebook.com", gclid: "google.com", gbraid: "google.com", wbraid: "google.com", dclid: "google.com", srsltid: "google.com",
  _gl: "google.com", ttclid: "tiktok.com", msclkid: "bing.com", twclid: "x.com", li_fat_id: "linkedin.com", yclid: "yandex.com",
  epik: "pinterest.com", igsh: "www.instagram.com", igshid: "www.instagram.com", si: "youtube.com", sub_confirmation: "youtube.com",
  mc_cid: "mailchimp.com", mc_eid: "mailchimp.com",
};

const paramGlyphs: Record<string, Glyph> = {
  utm_source: "globe", utm_medium: "megaphone", utm_campaign: "flag", utm_term: "search", utm_content: "layers", utm_id: "tag", ref: "link", nocache: "refresh",
};

const known = (map: Record<string, string>, key: string) => (Object.hasOwn(map, key) ? map[key] : undefined);

export type Kind = "source" | "device" | "browser" | "language" | "ip" | "robot" | "path" | "param";

/** The icon that goes with a value of the given kind. */
export function ValueIcon({ kind, value, flag }: { kind: Kind; value: string; flag?: string }) {
  const lower = value.toLowerCase();
  // eslint-disable-next-line @next/next/no-img-element
  if (kind === "language" && flag) return <img src={flag} alt="" width={18} height={12} className="shrink-0 rounded-sm" />;
  if (kind === "language") return <span className="shrink-0 rounded bg-navy px-1 text-[0.65rem] font-bold uppercase leading-4 text-white">{value}</span>;
  if (kind === "device") return <Icon name={value === "mobile" || value === "tablet" ? value : "desktop"} />;
  if (kind === "ip") return <Icon name="server" />;
  if (kind === "path") {
    if (value === "/youtube" || value === "/subscribe") return <Favicon domain="youtube.com" fallback="play" />;
    return <Icon name={value === "/" ? "home" : "page"} />;
  }
  if (kind === "browser") {
    const domain = known(browsers, value);
    return domain ? <Favicon domain={domain} fallback="globe" /> : <Icon name="mobile" />;
  }
  if (kind === "robot") {
    const domain = known(robots, value);
    return domain ? <Favicon domain={domain} fallback="robot" /> : <Icon name="robot" />;
  }
  if (kind === "param") {
    const domain = known(params, lower);
    const glyph = Object.hasOwn(paramGlyphs, lower) ? paramGlyphs[lower] : "tag";
    return domain ? <Favicon domain={domain} fallback={glyph} /> : <Icon name={glyph} />;
  }
  if (value === "(direct)") return <Icon name="direct" />;
  if (lower === "email" || lower === "newsletter") return <Icon name="mail" />;
  const site = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(lower) ? lower : undefined;
  const domain = known(sites, lower) ?? (site === "instagram.com" || site === "l.instagram.com" ? sites.instagram : site);
  return domain ? <Favicon key={domain} domain={domain} fallback="globe" /> : <Icon name="globe" />;
}
