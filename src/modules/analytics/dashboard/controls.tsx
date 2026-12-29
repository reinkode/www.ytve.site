"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ES, US } from "country-flag-icons/string/3x2";
import { localeCookie, type Locale } from "../config";
import { ConfirmDialog } from "./confirm-dialog";
import { linksText } from "./links-text";

const languages: { id: Locale; name: string; flag: string }[] = [{ id: "en", name: "English", flag: US }, { id: "es", name: "Español", flag: ES }];

function choose(locale: Locale) {
  document.cookie = `${localeCookie}=${locale}; path=/; max-age=31536000; samesite=lax`;
  window.location.reload();
}

const Flag = ({ svg }: { svg: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={`data:image/svg+xml,${encodeURIComponent(svg)}`} alt="" width={21} height={14} className="rounded-sm" />
);

/** The languages inside a menu, as a list to pick from. */
export function LanguageChoice({ locale, label }: { locale: Locale; label: string }) {
  return (
    <label className="block border-t border-navy/10 px-3 py-2 text-sm text-muted">
      {label}
      <span className="mt-1 flex items-center gap-2">
        <Flag svg={(languages.find((l) => l.id === locale) ?? languages[0]).flag} />
        <select value={locale} onChange={(event) => choose(event.target.value as Locale)}
          className="grow rounded-md border-2 border-navy/20 bg-white px-2 py-1 text-base text-navy">
          {languages.map((l) => <option key={l.id} value={l.id} lang={l.id}>{l.name}</option>)}
        </select>
      </span>
    </label>
  );
}

export function DeleteButton({ label, question, recount, locale }: { label: string; question: string; recount?: boolean; locale: Locale }) {
  const button = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button ref={button} type="button" className="cursor-pointer text-brand underline underline-offset-4" onClick={() => dialog.current?.showModal()}>{label}</button>
      <ConfirmDialog ref={dialog} icon="trash" question={question} cancel={linksText[locale].cancel}>
        <button type="button" className="btn btn-brand cursor-pointer" onClick={() => {
          if (recount) countThisBrowser();
          dialog.current?.close();
          button.current?.form?.requestSubmit();
        }}>{label}</button>
      </ConfirmDialog>
    </>
  );
}

/** Shows the language in use; pressing it changes to the next one. */
export function LanguageButton({ locale }: { locale: Locale }) {
  const at = Math.max(0, languages.findIndex((l) => l.id === locale));
  const current = languages[at];
  const next = languages[(at + 1) % languages.length];
  return (
    <button type="button" title={next.name} aria-label={`${current.name} → ${next.name}`} onClick={() => choose(next.id)}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border-2 border-navy/30 px-2 py-1 font-display text-lg font-bold uppercase">
      <Flag svg={current.flag} />{current.id}
    </button>
  );
}

/** Leaves this browser out of the statistics, or lets it in. The server reads the cookie for short links. */
function exclude(yes: boolean) {
  try {
    localStorage.setItem("owner", yes ? "1" : "0");
    document.cookie = `owner=1; path=/; max-age=${yes ? 31536000 : 0}; samesite=lax`;
  } catch {
    // Storage disabled.
  }
}

const OWNER_CHANGED = "owner-change";

/** After statistics are deleted this browser is counted again, so new tests show up. */
export function countThisBrowser() {
  exclude(false);
  window.dispatchEvent(new Event(OWNER_CHANGED));
}

/** Says whether this browser is counted and lets its user change it. It is left out until they ask. */
export function OwnVisits({ t }: { t: { ownOut: string; ownIn: string; countMe: string; skipMe: string } }) {
  const [counted, setCounted] = useState<boolean | null>(null);
  useEffect(() => {
    const read = () => {
      let choice = false;
      try {
        choice = localStorage.getItem("owner") === "0";
      } catch {
        // Storage disabled.
      }
      exclude(!choice);
      setCounted(choice);
    };
    read();
    window.addEventListener(OWNER_CHANGED, read);
    return () => window.removeEventListener(OWNER_CHANGED, read);
  }, []);
  if (counted === null) return null;
  return (
    <span>
      {counted ? t.ownIn : t.ownOut}{" "}
      <button type="button" className="cursor-pointer text-brand underline underline-offset-4"
        onClick={() => {
          exclude(counted);
          setCounted(!counted);
        }}>
        {counted ? t.skipMe : t.countMe}
      </button>
    </span>
  );
}

/** Calls back as soon as the server records something, while this tab is visible. */
export function useServerNotice(onNotice: () => void) {
  const latest = useRef(onNotice);
  useEffect(() => {
    latest.current = onNotice;
  });
  useEffect(() => {
    let source: EventSource | undefined;
    // A hidden tab lets go of its connection and takes a new one when it is looked at again.
    const follow = () => {
      source?.close();
      source = document.hidden ? undefined : new EventSource("/dashboard/stream/");
      if (source) source.onmessage = () => latest.current();
    };
    follow();
    document.addEventListener("visibilitychange", follow);
    return () => {
      document.removeEventListener("visibilitychange", follow);
      source?.close();
    };
  }, []);
}

/** Tells the server the time zone of this computer, and reloads the figures if it was counting with another. */
export function LocalZone({ current }: { current: string }) {
  const router = useRouter();
  useEffect(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!zone || zone === current) return;
    document.cookie = `tz=${encodeURIComponent(zone)}; path=/dashboard; max-age=31536000; samesite=lax`;
    router.refresh();
  }, [current, router]);
  return null;
}

/** A list that opens under its button and closes on a click outside or with Escape. */
export function Menu({ trigger, label, current, children }: { trigger: React.ReactNode; label: string; current: boolean; children: React.ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !box.current?.contains(event.target as Node)) box.current?.removeAttribute("open");
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  return (
    <details ref={box} className="group/menu relative">
      <summary title={label} className={`flex cursor-pointer list-none items-center gap-1.5 rounded-md border-2 border-navy/20 px-3 py-1 hover:border-brand [&::-webkit-details-marker]:hidden ${current ? "font-bold text-brand" : ""}`}>
        {trigger}
        <span aria-hidden="true" className="text-xs transition-transform group-open/menu:rotate-180">▼</span>
      </summary>
      <div className="absolute right-0 z-30 mt-1 grid min-w-52 rounded-xl border border-navy/10 bg-white p-1 shadow-lg">{children}</div>
    </details>
  );
}

/** Changes which business is being looked at. The server checks that it may be. */
export function WorkspaceSwitch({ label, current, options }: { label: string; current: string; options: [string, string][] }) {
  return (
    <select aria-label={label} title={label} value={current} className="rounded-md border-2 border-navy/30 bg-white px-2 py-1 text-base font-semibold"
      onChange={(event) => {
        document.cookie = `workspace=${event.target.value}; path=/dashboard; max-age=31536000; samesite=lax`;
        window.location.assign("/dashboard/");
      }}>
      {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
    </select>
  );
}

/** Keeps the chosen period until the browser is closed, for both Stats and Links. */
export function RememberPeriod({ value }: { value: string }) {
  useEffect(() => {
    document.cookie = `period=${encodeURIComponent(value)}; path=/dashboard; samesite=strict`;
  }, [value]);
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
  // Written in the browser only: the server does not know the clock of whoever is looking.
  const [shown, setShown] = useState("");
  useEffect(() => setShown(new Date(value).toLocaleString()), [value]);
  return <time dateTime={value}>{shown}</time>;
}

/** A choice kept in a cookie until the browser is closed. Off by default. */
function Toggle({ cookie, on, label, children, maxAge }: { cookie: string; on: boolean; label: string; children: React.ReactNode; maxAge?: number }) {
  // Only the data is asked for again: a reload would close whatever had been opened.
  const router = useRouter();
  return (
    <button type="button" aria-pressed={on} aria-label={label} title={label}
      className="cursor-pointer rounded-md border-2 border-navy/30 p-1.5 aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-white"
      onClick={() => {
        document.cookie = `${cookie}=${on ? "" : "1"}; path=/dashboard; samesite=strict${on ? "; max-age=0" : maxAge ? `; max-age=${maxAge}` : ""}`;
        router.refresh();
      }}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

/** Whether short link clicks join the page views of the general statistics. Off unless chosen, and remembered. */
export function LinksSwitch({ on, label }: { on: boolean; label: string }) {
  return (
    <Toggle cookie="with_links" on={on} label={label} maxAge={31_536_000}>
      <path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1" />
      {!on && <path d="M3 3l18 18" />}
    </Toggle>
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
