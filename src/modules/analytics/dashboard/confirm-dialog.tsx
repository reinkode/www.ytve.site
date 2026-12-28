"use client";
// The one confirmation window of the dashboard: every question before changing or deleting something uses it.
import { Icon, type Glyph } from "./icons";

export function ConfirmDialog({ ref, icon, question, cancel, children }: {
  ref: React.RefObject<HTMLDialogElement | null>; icon: Glyph; question: string; cancel: string;
  /** The button that goes ahead. */
  children: React.ReactNode;
}) {
  return (
    <dialog ref={ref} aria-label={question}
      className="rise m-auto w-[min(26rem,90vw)] rounded-2xl border border-navy/10 bg-white p-6 text-left font-sans font-normal whitespace-normal text-navy shadow-2xl backdrop:bg-navy/60">
      <span className="inline-flex rounded-xl bg-brand/10 p-2 text-brand"><Icon name={icon} className="size-6" /></span>
      <p className="mt-3 text-base">{question}</p>
      <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
        <button type="button" autoFocus onClick={() => ref.current?.close()}
          className="cursor-pointer rounded-md border-2 border-navy/30 px-4 py-2 font-semibold transition hover:border-brand hover:text-brand">{cancel}</button>
        {children}
      </div>
    </dialog>
  );
}
