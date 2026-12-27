"use client";
import { useState, type FormEvent } from "react";
import type { Dictionary } from "@/content/en";
import { privacy } from "@/content/privacy";
import type { Locale } from "@/i18n/config";

type Status = "idle" | "sending" | "sent" | "failed";

export default function LeadForm({ locale, t }: { locale: Locale; t: Dictionary["form"] }) {
  const [status, setStatus] = useState<Status>("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setStatus("sending");
    try {
      const response = await fetch("/api/contact/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(data), consent: data.get("consent") === "on", locale }),
      });
      setStatus(response.ok ? "sent" : "failed");
    } catch {
      setStatus("failed");
    }
  }

  if (status === "sent") return <p role="status" className="text-xl font-bold">{t.sent}</p>;

  const field = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2";
  return (
    <form onSubmit={submit} className="grid max-w-xl gap-4">
      <h3 className="text-3xl font-bold">{t.title}</h3>
      <label>
        {t.name}
        <input name="name" required maxLength={100} autoComplete="name" className={field} />
      </label>
      <label>
        {t.email}
        <input name="email" type="email" required maxLength={254} autoComplete="email" className={field} />
      </label>
      <label>
        {t.message}
        <textarea name="message" rows={4} maxLength={2000} className={field} />
      </label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <label className="flex gap-3 text-base text-muted">
        <input name="consent" type="checkbox" required className="mt-1 size-4 shrink-0 accent-brand" />
        <span>
          {t.consent}{" "}
          <a href={`/${locale}/privacy/`} target="_blank" className="underline underline-offset-4">{privacy[locale].title}</a>
        </span>
      </label>
      {status === "failed" && <p role="alert" className="text-brand">{t.failed}</p>}
      <button type="submit" disabled={status === "sending"} className="btn btn-brand cursor-pointer justify-self-start disabled:opacity-60">
        {status === "sending" ? t.sending : t.send}
      </button>
    </form>
  );
}
