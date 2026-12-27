import type { Locale } from "../config";
import type { Role } from "../shared/roles";

const en = {
  profile: "Profile", current: "Current password", next: "New password", repeat: "Repeat the new password", change: "Change password",
  changed: "Password changed.", closes: "12 characters or more. Sessions open on other devices are closed.",
  forgot: "If you forget it, set a new DASHBOARD_PASSWORD in Hostinger and that one will work again.",
  nav: "Settings", intro: "Only administrators see this screen.", groups: "Permission groups", create: "New user", users: "Users",
  username: "User", password: "Password", newPassword: "New password (optional)", group: "Group", add: "Create user",
  active: "Active", save: "Save", remove: "Delete", owner: "the owner; its password is changed from Profile", confirm: "Delete the user {name}?",
  rules: "User: 3 to 40 lowercase letters, numbers, - or _. Password: 12 characters or more.",
  userField: "User (the owner is admin, or leave it empty)",
  roles: { admin: "Admins", full: "Full access", reader: "Readers" } as Record<Role, string>,
  can: {
    admin: "Everything, including users, this screen and deleting all statistics.",
    full: "All statistics, IP addresses and the access log; creates, changes and deletes links and the statistics of an address.",
    reader: "Only looks: statistics, live view, maps and links. No IP addresses, access log or changes.",
  } as Record<Role, string>,
  errors: { invalid: "Check the user name and the password.", taken: "That user already exists.", current: "The current password is wrong.", short: "The new password needs 12 to 200 characters.", repeat: "The two new passwords are different.", locked: "Too many attempts. Wait 15 minutes." } as Record<string, string>,
};

export const usersText: Record<Locale, typeof en> = {
  en,
  es: {
    profile: "Perfil", current: "Contraseña actual", next: "Nueva contraseña", repeat: "Repite la nueva contraseña", change: "Cambiar contraseña",
    changed: "Contraseña cambiada.", closes: "12 caracteres o más. Las sesiones abiertas en otros dispositivos se cierran.",
    forgot: "Si la olvidas, pon una DASHBOARD_PASSWORD nueva en Hostinger y esa volverá a valer.",
    nav: "Configuración", intro: "Solo los administradores ven esta pantalla.", groups: "Grupos de permisos", create: "Nuevo usuario", users: "Usuarios",
    username: "Usuario", password: "Contraseña", newPassword: "Nueva contraseña (opcional)", group: "Grupo", add: "Crear usuario",
    active: "Activo", save: "Guardar", remove: "Borrar", owner: "el propietario; su contraseña se cambia desde Perfil", confirm: "¿Borrar el usuario {name}?",
    rules: "Usuario: de 3 a 40 letras minúsculas, números, - o _. Contraseña: 12 caracteres o más.",
    userField: "Usuario (el propietario es admin, o déjalo vacío)",
    roles: { admin: "Admins", full: "Full access", reader: "Readers" },
    can: {
      admin: "Todo, incluidos los usuarios, esta pantalla y borrar todas las estadísticas.",
      full: "Todas las estadísticas, direcciones IP y registro de accesos; crea, cambia y borra enlaces y las estadísticas de una dirección.",
      reader: "Solo consulta: estadísticas, en vivo, mapas y enlaces. Sin direcciones IP, registro de accesos ni cambios.",
    },
    errors: { invalid: "Revisa el nombre de usuario y la contraseña.", taken: "Ese usuario ya existe.", current: "La contraseña actual no es correcta.", short: "La nueva contraseña necesita de 12 a 200 caracteres.", repeat: "Las dos contraseñas nuevas no coinciden.", locked: "Demasiados intentos. Espera 15 minutos." },
  },
};
