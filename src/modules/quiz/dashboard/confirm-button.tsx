"use client";
import { useId, useRef, useState } from "react";
import { ConfirmDialog } from "@/modules/analytics/dashboard/confirm-dialog";
import { countThisBrowser } from "@/modules/analytics/dashboard/controls";

/** A button that asks before running its action. */
export function ConfirmButton({ action, fields, label, question, cancel, className }: {
  action: (form: FormData) => Promise<void>; fields: Record<string, string>; label: string; question: string; cancel: string; className: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={className} onClick={() => dialog.current?.showModal()}>{label}</button>
      <ConfirmDialog ref={dialog} icon="trash" question={question} cancel={cancel}>
        <form action={action} onSubmit={() => dialog.current?.close()}>
          {Object.entries(fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
          <button type="submit" className="btn btn-brand cursor-pointer">{label}</button>
        </form>
      </ConfirmDialog>
    </>
  );
}

type DeleteTexts = { label: string; question: string; cancel: string; warning: string; keep: string; keepHint: string; destination: string; drop: string; dropHint: string };

/** Deleting a quiz that has short links also asks what happens to them. */
export function DeleteQuizButton({ action, token, links, fallback, t, className }: {
  action: (form: FormData) => Promise<void>; token: string; links: string[]; fallback: string; t: DeleteTexts; className: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useId();
  const [choice, setChoice] = useState("keep");
  return (
    <>
      <button type="button" className={className} onClick={() => dialog.current?.showModal()}>{t.label}</button>
      <ConfirmDialog ref={dialog} icon="trash" question={t.question} cancel={t.cancel}>
        <button type="submit" form={form} className="btn btn-brand cursor-pointer">{t.label}</button>
        {links.length > 0 && (
          <div className="order-first w-full text-left text-base">
            <p className="font-semibold break-all">{t.warning} {links.join(", ")}</p>
            <label className="mt-3 flex cursor-pointer gap-2">
              <input type="radio" name="links" value="keep" form={form} checked={choice === "keep"} onChange={() => setChoice("keep")} className="mt-1.5 accent-brand" />
              <span>{t.keep}<span className="block text-sm text-muted">{t.keepHint}</span></span>
            </label>
            {choice === "keep" && (
              <label className="mt-2 block pl-6 text-sm">{t.destination}
                <input name="destination" form={form} defaultValue={fallback} maxLength={1000} className="mt-1 w-full rounded-md border-2 border-navy/20 px-2 py-1 text-base" />
              </label>
            )}
            <label className="mt-3 flex cursor-pointer gap-2">
              <input type="radio" name="links" value="delete" form={form} checked={choice === "delete"} onChange={() => setChoice("delete")} className="mt-1.5 accent-brand" />
              <span>{t.drop}<span className="block text-sm text-brand">{t.dropHint}</span></span>
            </label>
          </div>
        )}
        <form id={form} action={action} onSubmit={() => dialog.current?.close()} className="hidden">
          <input type="hidden" name="token" value={token} />
        </form>
      </ConfirmDialog>
    </>
  );
}

type StatsTexts = { label: string; question: string; cancel: string; confirm: string; only: string; onlyHint: string; also: string; alsoHint: string };

/** Deleting statistics asks whether the clicks on the short links go too. */
export function DeleteStatsButton({ action, token, links, t, className }: {
  action: (form: FormData) => Promise<void>; token: string; links: string[]; t: StatsTexts; className: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useId();
  const [choice, setChoice] = useState("keep");
  return (
    <>
      <button type="button" className={className} onClick={() => { setChoice("keep"); dialog.current?.showModal(); }}>{t.label}</button>
      <ConfirmDialog ref={dialog} icon="trash" question={t.question} cancel={t.cancel}>
        <button type="submit" form={form} className="btn btn-brand cursor-pointer">{t.confirm}</button>
        {links.length > 0 && (
          <div className="order-first w-full text-left text-base">
            <label className="flex cursor-pointer gap-2">
              <input type="radio" name="links" value="keep" form={form} checked={choice === "keep"} onChange={() => setChoice("keep")} className="mt-1.5 accent-brand" />
              <span>{t.only}<span className="block text-sm text-muted">{t.onlyHint}</span></span>
            </label>
            <label className="mt-3 flex cursor-pointer gap-2">
              <input type="radio" name="links" value="delete" form={form} checked={choice === "delete"} onChange={() => setChoice("delete")} className="mt-1.5 accent-brand" />
              <span>{t.also}<span className="block text-sm break-all text-brand">{t.alsoHint} {links.join(", ")}</span></span>
            </label>
          </div>
        )}
        <form id={form} action={action} onSubmit={() => { countThisBrowser(); dialog.current?.close(); }} className="hidden">
          <input type="hidden" name="token" value={token} />
        </form>
      </ConfirmDialog>
    </>
  );
}
