"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { Locale } from "@/i18n/config";

/** Sends visits and key clicks to our own statistics. Uses no cookies. */
export default function Tracker({ locale }: { locale: Locale }) {
  const pathname = usePathname();

  useEffect(() => {
    if (isOwner()) return;
    const query = new URLSearchParams(window.location.search);
    let referrer = "";
    try {
      const host = new URL(document.referrer).hostname.replace(/^www\./, "");
      if (host !== window.location.hostname.replace(/^www\./, "")) referrer = host;
    } catch {
      // No referrer.
    }
    send({
      type: "view",
      path: pathname,
      lang: locale,
      referrer,
      source: query.get("utm_source"),
      medium: query.get("utm_medium"),
      campaign: query.get("utm_campaign"),
    });
  }, [pathname, locale]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (isOwner() || !(event.target instanceof Element)) return;
      const element = event.target.closest("a, [data-track]");
      if (!element) return;
      const href = element.getAttribute("href") ?? "";
      const type =
        element.getAttribute("data-track") ??
        (href.includes("sub_confirmation") ? "subscribe" : href.includes("youtube.com") ? "youtube" : null);
      if (type) send({ type, path: window.location.pathname, lang: locale });
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [locale]);

  return null;
}

/** The dashboard marks its owner's browser so their own visits are not counted. */
function isOwner() {
  try {
    return localStorage.getItem("owner") === "1";
  } catch {
    return false;
  }
}

function send(data: Record<string, string | null>) {
  fetch("/api/track/", { method: "POST", body: JSON.stringify(data), keepalive: true }).catch(() => {});
}
