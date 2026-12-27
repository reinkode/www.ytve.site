import type { Locale } from "../config";

const en = {
  general: "General (whole site)", manage: "Users and workspaces", switch: "Workspace", workspaces: "Workspaces", create: "New workspace", name: "Name",
  paths: "Assigned pages, one per line", pathsHelp: "Example: /client-a. It includes the pages below it. \"/\" is only the home page.",
  add: "Create workspace", save: "Save", remove: "Delete workspace",
  confirm: "Delete the workspace {name}? Its links are kept as general links.",
  members: "Members", noMembers: "Nobody yet.", addExisting: "Add an existing user", addNew: "Create a user and add it",
  username: "User", password: "Password (12 or more)", newPassword: "New password", group: "Group", addMember: "Add", take: "Remove",
  confirmTake: "Remove {name} from this workspace?",
  noPages: "This workspace has no pages assigned yet. An administrator can assign them in Settings.",
  none: "You do not belong to any workspace yet. Ask an administrator to add you.", only: "Only workspaces",
  errors: {
    name: "Write a name.", invalid: "Check the user name and the password.", taken: "That user already exists: add it as an existing user.",
    nouser: "There is no user with that name.",
  } as Record<string, string>,
};

export const workspacesText: Record<Locale, typeof en> = {
  en,
  es: {
    general: "General (todo el sitio)", manage: "Usuarios y workspaces", switch: "Workspace", workspaces: "Workspaces", create: "Nuevo workspace", name: "Nombre",
    paths: "Páginas asignadas, una por línea", pathsHelp: "Ejemplo: /cliente-a. Incluye las páginas que cuelgan de ella. \"/\" es solo la portada.",
    add: "Crear workspace", save: "Guardar", remove: "Borrar workspace",
    confirm: "¿Borrar el workspace {name}? Sus enlaces se conservan como enlaces generales.",
    members: "Miembros", noMembers: "Todavía nadie.", addExisting: "Añadir un usuario existente", addNew: "Crear un usuario y añadirlo",
    username: "Usuario", password: "Contraseña (12 o más)", newPassword: "Nueva contraseña", group: "Grupo", addMember: "Añadir", take: "Quitar",
    confirmTake: "¿Quitar a {name} de este workspace?",
    noPages: "Este workspace todavía no tiene páginas asignadas. Un administrador puede asignarlas en Configuración.",
    none: "Todavía no perteneces a ningún workspace. Pide a un administrador que te añada.", only: "Solo workspaces",
    errors: {
      name: "Escribe un nombre.", invalid: "Revisa el nombre de usuario y la contraseña.", taken: "Ese usuario ya existe: añádelo como usuario existente.",
      nouser: "No hay ningún usuario con ese nombre.",
    },
  },
};
