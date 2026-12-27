// The three permission groups and what each one may do. Checked on the server; the screens follow.
export const roles = ["admin", "full", "reader"] as const;
export type Role = (typeof roles)[number];
/** Group for the whole website; "none" only enters through workspaces. */
export type GlobalRole = Role | "none";

const allowed = {
  /** Create, change, pause and delete short links, and delete the statistics of one address. */
  edit: ["admin", "full"],
  /** See IP addresses. */
  ips: ["admin", "full"],
  accessLog: ["admin", "full"],
  /** Delete every statistic at once. */
  purge: ["admin"],
  /** Create and change users. */
  users: ["admin"],
} satisfies Record<string, Role[]>;

export type Permission = keyof typeof allowed;
export const can = (role: Role, permission: Permission) => (allowed[permission] as Role[]).includes(role);
export const isRole = (value: string): value is Role => (roles as readonly string[]).includes(value);
