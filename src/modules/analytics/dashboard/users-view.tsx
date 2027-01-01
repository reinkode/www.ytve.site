// Screen for administrators: the people who may open the dashboard and their group.
import type { Locale } from "../config";
import { MIN_PASSWORD } from "../server/auth";
import { listUsers } from "../server/users";
import { roles } from "../shared/roles";
import { addUser, changeUser, removeUser } from "./actions";
import { DeleteButton } from "./controls";
import { usersText } from "./users-text";
import { workspacesText } from "./workspaces-text";
import { Help } from "./help";

const card = "mt-4 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm";
const field = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";

export async function UsersView({ locale, error }: { locale: Locale; error?: string }) {
  const t = usersText[locale];
  const users = await listUsers();
  const options = [
    <option key="none" value="none">{workspacesText[locale].only}</option>,
    ...roles.map((role) => <option key={role} value={role}>{t.roles[role]}</option>),
  ];

  return (
    <>
      <p className="mt-4 text-base text-muted">{t.intro}</p>
      {error && t.errors[error] && <p role="alert" className="mt-2 text-brand">{t.errors[error]}</p>}

      <section className={card}>
        <h2 className="text-2xl font-bold">{t.groups}<Help topic="groups" locale={locale} /></h2>
        <dl className="mt-2 grid gap-2 text-base">
          {roles.map((role) => (
            <div key={role}><dt className="inline font-semibold">{t.roles[role]}: </dt><dd className="inline text-muted">{t.can[role]}</dd></div>
          ))}
        </dl>
      </section>

      <section className={card}>
        <h2 className="text-2xl font-bold">{t.create}<Help topic="newUser" locale={locale} /></h2>
        <form action={addUser} className="mt-3 grid items-end gap-3 md:grid-cols-4">
          <label>{t.username}<input name="username" required pattern="[a-z0-9][a-z0-9_\-]{2,39}" autoComplete="off" className={field} /></label>
          <label>{t.password}<input name="password" type="password" required minLength={MIN_PASSWORD} maxLength={200} autoComplete="new-password" className={field} /></label>
          <label>{t.group}<select name="role" defaultValue="none" className={field}>{options}</select></label>
          <button type="submit" className="btn btn-brand cursor-pointer">{t.add}</button>
        </form>
        <p className="mt-2 text-sm text-muted">{t.rules}</p>
      </section>

      <section className={card}>
        <h2 className="text-2xl font-bold">{t.users} ({users.length + 1})<Help topic="users" locale={locale} /></h2>
        <p className="mt-3 border-t border-navy/10 pt-3"><strong>admin</strong> <span className="text-muted">· {t.roles.admin} · {t.owner}</span></p>
        <ul>
          {users.map((user) => (
            <li key={user.username} className="mt-3 flex flex-wrap items-end gap-3 border-t border-navy/10 pt-3">
              <form key={`${user.role}-${user.enabled}`} action={changeUser} className="flex grow flex-wrap items-end gap-3">
                <input type="hidden" name="username" value={user.username} />
                <p className="min-w-32 py-2 font-semibold">{user.username}</p>
                <label>{t.group}<select name="role" defaultValue={user.role} className={field}>{options}</select></label>
                <label>{t.newPassword}<input name="password" type="password" minLength={MIN_PASSWORD} maxLength={200} autoComplete="new-password" className={field} /></label>
                <label className="flex items-center gap-2 py-2"><input type="checkbox" name="enabled" defaultChecked={Boolean(user.enabled)} />{t.active}</label>
                <button type="submit" className="cursor-pointer rounded-md bg-navy px-4 py-2 text-white">{t.save}</button>
              </form>
              <form action={removeUser} className="py-2">
                <input type="hidden" name="username" value={user.username} />
                <DeleteButton locale={locale} label={t.remove} question={t.confirm.replace("{name}", user.username)} />
              </form>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
