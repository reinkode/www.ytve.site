"use client";
import { useEffect, useState } from "react";
import { localeCookie, type Locale } from "../config";

export function DeleteButton({ label, question }: { label: string; question: string }) {
  return (
    <button type="submit" className="cursor-pointer text-brand underline underline-offset-4"
      onClick={(event) => { if (!window.confirm(question)) event.preventDefault(); }}>
      {label}
    </button>
  );
}

export function LanguageButton({ locale }: { locale: Locale }) {
  const other: Locale = locale === "en" ? "es" : "en";
  return (
    <button type="button" className="cursor-pointer rounded-md border-2 border-navy/30 px-2 py-1 font-display text-lg font-bold uppercase"
      onClick={() => {
        document.cookie = `${localeCookie}=${other}; path=/; max-age=31536000; samesite=lax`;
        window.location.reload();
      }}>
      {other}
    </button>
  );
}

/** Excludes the owner's browser from the statistics. */
export function MarkOwner() {
  useEffect(() => {
    try {
      localStorage.setItem("owner", "1");
      // Lets the server skip the owner's clicks on short links.
      document.cookie = "owner=1; path=/; max-age=31536000; samesite=lax";
    } catch {
      // Storage disabled.
    }
  }, []);
  return null;
}

/** Each visit pushes the end of the session forward. */
export function KeepSignedIn() {
  useEffect(() => {
    fetch("/dashboard/session/", { cache: "no-store" }).catch(() => {});
  }, []);
  return null;
}

/** The server does not know the owner's time zone, the browser does. */
export function LocalTime({ value }: { value: string }) {
  return <time dateTime={value} suppressHydrationWarning>{new Date(value).toLocaleString()}</time>;
}

/** A choice kept in a cookie until the browser is closed. Off by default. */
function Toggle({ cookie, on, label, children }: { cookie: string; on: boolean; label: string; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} aria-label={label} title={label}
      className="cursor-pointer rounded-md border-2 border-navy/30 p-1.5 aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-white"
      onClick={() => {
        document.cookie = `${cookie}=${on ? "" : "1"}; path=/dashboard; samesite=strict${on ? "; max-age=0" : ""}`;
        window.location.reload();
      }}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

export function EyeButton({ shown, label }: { shown: boolean; label: string }) {
  return (
    <Toggle cookie="show_ip" on={shown} label={label}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {!shown && <path d="M4 4l16 16" />}
    </Toggle>
  );
}

export function RobotButton({ shown, label }: { shown: boolean; label: string }) {
  return (
    <Toggle cookie="show_bots" on={shown} label={label}>
      <rect x="4" y="8" width="16" height="12" rx="2" />
      <path d="M12 8V4M9 13v1M15 13v1M9 17h6" />
      {!shown && <path d="M3 3l18 18" />}
    </Toggle>
  );
}
