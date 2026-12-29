"use client";
// Taking an address away from a quiz, or bringing an existing link to it. Both ask first.
import { useId, useRef, useState } from "react";
import { ConfirmDialog } from "@/modules/analytics/dashboard/confirm-dialog";

type Action = (form: FormData) => Promise<void>;
const tool = "cursor-pointer rounded-md border border-navy/20 bg-white px-3 py-1.5 text-base hover:border-brand hover:text-brand";
const input = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";

export function UnlinkButton({ action, token, name, fallback, t }: {
  action: Action; token: string; name: string; fallback: string;
  t: { label: string; question: string; destination: string; cancel: string };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useId();
  return (
    <>
      <button type="button" className={`${tool} text-sm`} onClick={() => dialog.current?.showModal()}>{t.label}</button>
      <ConfirmDialog ref={dialog} icon="warning" question={t.question} cancel={t.cancel}>
        <button type="submit" form={form} className="btn btn-brand cursor-pointer">{t.label}</button>
        <label className="order-first block w-full text-left text-sm">{t.destination}
          <input name="destination" form={form} defaultValue={fallback} required maxLength={1000} className={input} />
        </label>
        <form id={form} action={action} onSubmit={() => dialog.current?.close()} className="hidden">
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="name" value={name} />
        </form>
      </ConfirmDialog>
    </>
  );
}

export function LinkExisting({ action, token, links, t }: {
  action: Action; token: string; links: { slug: string; label: string; destination: string }[];
  t: { label: string; pick: string; button: string; question: string; cancel: string };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [slug, setSlug] = useState("");
  const chosen = links.find((link) => link.slug === slug);
  return (
    <div className="mt-2 flex flex-wrap items-end gap-2">
      <label className="min-w-48 grow">{t.label}
        <select value={chosen ? slug : ""} onChange={(e) => setSlug(e.target.value)} className={input}>
          <option value="">{t.pick}</option>
          {links.map((link) => <option key={link.slug} value={link.slug}>{link.label} → {link.destination}</option>)}
        </select>
      </label>
      <button type="button" disabled={!chosen} className={`${tool} disabled:cursor-not-allowed disabled:opacity-50`} onClick={() => dialog.current?.showModal()}>{t.button}</button>
      <ConfirmDialog ref={dialog} icon="warning" cancel={t.cancel}
        question={t.question.replace("{link}", () => chosen?.label ?? "").replace("{destination}", () => chosen?.destination ?? "")}>
        <form action={action} onSubmit={() => { dialog.current?.close(); setSlug(""); }}>
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="slug" value={slug} />
          <button type="submit" className="btn btn-brand cursor-pointer">{t.button}</button>
        </form>
      </ConfirmDialog>
    </div>
  );
}
