"use client";
import { useRef } from "react";
import { ConfirmDialog } from "@/modules/analytics/dashboard/confirm-dialog";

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
