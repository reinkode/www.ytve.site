// Everyone's own screen: who they are and how to change their password.
import type { Locale } from "../config";
import { MIN_PASSWORD, type Account } from "../server/auth";
import { changePassword } from "./actions";
import { usersText } from "./users-text";
import { workspacesText } from "./workspaces-text";
import { Help } from "./help";

const field = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";

export function ProfileView({ locale, account, error, saved }: { locale: Locale; account: Account; error?: string; saved?: boolean }) {
  const t = usersText[locale];
  const password = (name: string, label: string, auto: string) => (
    <label>{label}<input name={name} type="password" required minLength={name === "current" ? undefined : MIN_PASSWORD} maxLength={200} autoComplete={auto} className={field} /></label>
  );

  return (
    <section className="mt-4 max-w-md rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
      <h2 className="text-2xl font-bold">{t.profile}<Help topic="profile" locale={locale} /></h2>
      <p className="mt-1 text-base"><strong>{account.name || "admin"}</strong> <span className="text-muted">· {account.role === "none" ? workspacesText[locale].only : `${t.roles[account.role]} — ${t.can[account.role]}`}</span></p>
      {saved && <p role="status" className="mt-3 font-bold">{t.changed}</p>}
      {error && t.errors[error] && <p role="alert" className="mt-3 text-brand">{t.errors[error]}</p>}
      <form action={changePassword} className="mt-4 grid gap-3">
        {password("current", t.current, "current-password")}
        {password("password", t.next, "new-password")}
        {password("repeat", t.repeat, "new-password")}
        <button type="submit" className="btn btn-brand cursor-pointer">{t.change}</button>
      </form>
      <p className="mt-3 text-sm text-muted">{t.closes}{!account.name && ` ${t.forgot}`}</p>
    </section>
  );
}
