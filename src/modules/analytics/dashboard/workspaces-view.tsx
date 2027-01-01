// Screens to manage workspaces (administrators) and their members (administrators of each workspace).
import type { Locale } from "../config";
import { MIN_PASSWORD } from "../server/auth";
import { listUsers } from "../server/users";
import { listMembers, listWorkspaces, type Member, type Workspace } from "../server/workspaces";
import { roles } from "../shared/roles";
import { addMember, changeMember, removeWorkspace, saveWorkspace, takeMember } from "./actions";
import { DeleteButton } from "./controls";
import { usersText } from "./users-text";
import { workspacesText } from "./workspaces-text";
import { Help } from "./help";

const card = "mt-4 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm";
const field = "mt-1 w-full rounded-md border-2 border-navy/20 bg-white px-3 py-2 text-base";
const button = "cursor-pointer rounded-md bg-navy px-4 py-2 text-white";

type People = Awaited<ReturnType<typeof listUsers>>;

function Members({ locale, workspace, members, people }: { locale: Locale; workspace: Workspace; members: Member[]; people: People }) {
  const t = workspacesText[locale];
  const groups = roles.map((role) => <option key={role} value={role}>{usersText[locale].roles[role]}</option>);
  const own = members.filter((m) => m.workspace === workspace.id);
  // A password may only be reset for someone who has no access anywhere else.
  const resettable = (name: string) => people.some((u) => u.username === name && u.role === "none") && members.filter((m) => m.username === name).length === 1;
  const hidden = <input type="hidden" name="workspace" value={workspace.id} />;

  return (
    <div className="mt-4">
      <h3 className="text-xl font-bold">{t.members} ({own.length})<Help topic="members" locale={locale} /></h3>
      {own.length === 0 && <p className="text-muted">{t.noMembers}</p>}
      <ul>
        {own.map((m) => (
          <li key={m.username} className="mt-2 flex flex-wrap items-end gap-3 border-t border-navy/10 pt-2">
            <form key={m.role} action={changeMember} className="flex grow flex-wrap items-end gap-3">
              {hidden}
              <input type="hidden" name="username" value={m.username} />
              <p className="min-w-32 py-2 font-semibold">{m.username}</p>
              <label>{t.group}<select name="role" defaultValue={m.role} className={field}>{groups}</select></label>
              {resettable(m.username) && <label>{t.newPassword}<input name="password" type="password" minLength={MIN_PASSWORD} maxLength={200} autoComplete="new-password" className={field} /></label>}
              <button type="submit" className={button}>{t.save}</button>
            </form>
            <form action={takeMember} className="py-2">
              {hidden}
              <input type="hidden" name="username" value={m.username} />
              <DeleteButton locale={locale} label={t.take} question={t.confirmTake.replace("{name}", m.username)} />
            </form>
          </li>
        ))}
      </ul>
      {[false, true].map((create) => (
        <form key={String(create)} action={addMember} className="mt-3 grid items-end gap-3 md:grid-cols-4">
          {hidden}
          {create && <input type="hidden" name="create" value="yes" />}
          <label>{create ? t.addNew : t.addExisting}<input name="username" required placeholder={t.username} maxLength={40} autoComplete="off" autoCapitalize="none" className={field} /></label>
          {create ? <label>{t.password}<input name="password" type="password" required minLength={MIN_PASSWORD} maxLength={200} autoComplete="new-password" className={field} /></label> : <span />}
          <label>{t.group}<select name="role" defaultValue="reader" className={field}>{groups}</select></label>
          <button type="submit" className={button}>{t.addMember}</button>
        </form>
      ))}
    </div>
  );
}

/** The members of one workspace, for its administrators. */
export async function MembersView({ locale, workspace, error }: { locale: Locale; workspace: Workspace; error?: string }) {
  const t = workspacesText[locale];
  const [members, people] = await Promise.all([listMembers(), listUsers()]);
  return (
    <section className={card}>
      <h2 className="text-2xl font-bold">{workspace.name}</h2>
      {error && t.errors[error] && <p role="alert" className="mt-2 text-brand">{t.errors[error]}</p>}
      <Members locale={locale} workspace={workspace} members={members} people={people} />
    </section>
  );
}

export async function WorkspacesView({ locale, error }: { locale: Locale; error?: string }) {
  const t = workspacesText[locale];
  const [spaces, members, people] = await Promise.all([listWorkspaces(), listMembers(), listUsers()]);
  const fields = (workspace?: Workspace) => (
    <>
      <label>{t.name}<input name="name" required maxLength={80} defaultValue={workspace?.name} className={field} /></label>
      <label>{t.paths}<textarea name="paths" rows={2} maxLength={2000} defaultValue={workspace?.paths.join("\n")} placeholder="/cliente-a" className={field} /></label>
    </>
  );

  return (
    <>
      <section className={card}>
        <h2 className="text-2xl font-bold">{t.workspaces} ({spaces.length})<Help topic="workspaces" locale={locale} /></h2>
        {error && t.errors[error] && <p role="alert" className="mt-2 text-brand">{t.errors[error]}</p>}
        <form action={saveWorkspace} className="mt-3 grid items-end gap-3 md:grid-cols-[1fr_1fr_auto]">
          {fields()}
          <button type="submit" className="btn btn-brand cursor-pointer">{t.add}</button>
        </form>
        <p className="mt-2 text-sm text-muted">{t.pathsHelp}</p>
      </section>
      {spaces.map((workspace) => (
        <details key={workspace.id} className={card}>
          <summary className="cursor-pointer text-xl font-bold">{workspace.name} <span className="text-base font-normal text-muted">· {workspace.paths.join(", ") || "—"}</span></summary>
          <form key={`${workspace.name}|${workspace.paths.join()}`} action={saveWorkspace} className="mt-3 grid items-end gap-3 md:grid-cols-[1fr_1fr_auto]">
            <input type="hidden" name="id" value={workspace.id} />
            {fields(workspace)}
            <button type="submit" className={button}>{t.save}</button>
          </form>
          <Members locale={locale} workspace={workspace} members={members} people={people} />
          <form action={removeWorkspace} className="mt-4">
            <input type="hidden" name="id" value={workspace.id} />
            <DeleteButton locale={locale} label={t.remove} question={t.confirm.replace("{name}", workspace.name)} />
          </form>
        </details>
      ))}
    </>
  );
}
