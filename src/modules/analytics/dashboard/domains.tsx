"use client";
// The added domains that serve short links, and how to connect one.
import { useRef, useState } from "react";
import { siteHost, siteUrl, type Locale } from "../config";
import { dropDomain, saveDomain } from "./actions";
import { ConfirmDialog } from "./confirm-dialog";
import { Icon } from "./icons";
import { domainsText } from "./domains-text";

export function Domains({ locale, domains }: { locale: Locale; domains: string[] }) {
  const t = domainsText[locale];
  const [open, setOpen] = useState(false);
  const [removing, setRemoving] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const site = siteHost.replace(/^www\./, "");
  const fill = (value: string) => value.replaceAll("{site}", site).replaceAll("{url}", siteUrl);

  return (
    <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-4 text-base shadow-sm">
      <button type="button" aria-expanded={open} aria-controls="domains" onClick={() => setOpen(!open)} className="flex w-full cursor-pointer items-center gap-3 text-left hover:text-brand">
        <span className={`inline-flex transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-90" : ""}`}><Icon name="chevron" className="size-5" /></span>
        <span className="text-2xl font-bold">{t.title} ({domains.length})</span>
      </button>
      {open && (
        <div id="domains" className="rise">
          <p className="mt-2 text-muted">{fill(t.intro)}</p>
          <ul className="mt-3 grid gap-2">
            {domains.map((name) => (
              <li key={name} className="flex flex-wrap items-center gap-3">
                <span className="break-all font-semibold">{name}</span>
                <button type="button" className="cursor-pointer rounded-md border border-navy/20 px-3 py-1 text-brand hover:border-brand" onClick={() => {
                  setRemoving(name);
                  dialog.current?.showModal();
                }}>{t.remove}</button>
              </li>
            ))}
          </ul>
          <form action={saveDomain} className="mt-3 flex flex-wrap items-end gap-2">
            <label className="min-w-48 grow">{t.add}<input name="domain" required maxLength={253} autoCapitalize="none" spellCheck={false} placeholder={t.placeholder} className="mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2" /></label>
            <button type="submit" className="btn btn-brand cursor-pointer">{t.save}</button>
          </form>
          <details className="mt-4">
            <summary className="cursor-pointer font-semibold">{t.how}</summary>
            {t.cases.map(([title, steps]) => (
              <div key={title} className="mt-3">
                <p className="font-semibold">{fill(title)}</p>
                <ol className="mt-1 list-decimal pl-5">{steps.map((step) => <li key={step} className="mt-1 break-words">{fill(step)}</li>)}</ol>
              </div>
            ))}
          </details>
          <ConfirmDialog ref={dialog} icon="trash" question={t.question.replace("{name}", removing)} cancel={t.cancel}>
            <form action={dropDomain} onSubmit={() => dialog.current?.close()}>
              <input type="hidden" name="domain" value={removing} />
              <button type="submit" className="btn btn-brand cursor-pointer">{t.remove}</button>
            </form>
          </ConfirmDialog>
        </div>
      )}
    </section>
  );
}
