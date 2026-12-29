"use client";
// Playing a quiz that no short link leads to asks first: its own address is not one to share.
import { useRef } from "react";
import { ConfirmDialog } from "@/modules/analytics/dashboard/confirm-dialog";

export function PlayButton({ action, token, linkHref, t }: {
  action: (form: FormData) => Promise<void>; token: string; linkHref: string;
  t: { label: string; question: string; cancel: string; anyway: string; create: string };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="btn btn-brand cursor-pointer" onClick={() => dialog.current?.showModal()}>{t.label}</button>
      <ConfirmDialog ref={dialog} icon="warning" question={t.question} cancel={t.cancel}>
        <form action={action} onSubmit={() => dialog.current?.close()} className="flex flex-wrap justify-end gap-3">
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="enabled" value="1" />
          <button type="submit" className="cursor-pointer rounded-md border-2 border-navy/30 px-4 py-2 font-semibold transition hover:border-brand hover:text-brand">{t.anyway}</button>
          <button type="submit" name="then" value={linkHref} className="btn btn-brand cursor-pointer">{t.create}</button>
        </form>
      </ConfirmDialog>
    </>
  );
}
