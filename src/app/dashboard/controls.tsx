"use client";
import { useEffect, useState } from "react";
import { localeCookie, type Locale } from "@/i18n/config";

export function CopyButton({ value, label, done }: { value: string; label: string; done: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" className="cursor-pointer underline underline-offset-4 hover:text-brand"
      onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true))}>
      {copied ? done : label}
    </button>
  );
}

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
    } catch {
      // Storage disabled.
    }
  }, []);
  return null;
}
