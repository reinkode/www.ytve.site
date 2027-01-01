// Server-only database access. MySQL in production (DATABASE_URL), SQLite for local tests (SQLITE_PATH).
import mysql from "mysql2/promise";

export type Row = Record<string, string | number | null>;
type Value = string | number | null;
type Query = (sql: string, params?: Value[]) => Promise<Row[]>;

export const isDatabaseConfigured = () => Boolean(process.env.DATABASE_URL || process.env.SQLITE_PATH);

async function connect(): Promise<Query> {
  let query: Query;
  let autoId = "BIGINT AUTO_INCREMENT PRIMARY KEY";
  if (process.env.DATABASE_URL) {
    const pool = mysql.createPool({ uri: process.env.DATABASE_URL, connectionLimit: 5, connectTimeout: 10_000, charset: "utf8mb4" });
    query = async (sql, params = []) => {
      const [rows] = await pool.execute(sql, params);
      return Array.isArray(rows) ? (rows as Row[]) : [];
    };
  } else {
    const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
    const database = new DatabaseSync(process.env.SQLITE_PATH!);
    autoId = "INTEGER PRIMARY KEY AUTOINCREMENT";
    query = async (sql, params = []) => database.prepare(sql).all(...params) as Row[];
  }

  await query(`CREATE TABLE IF NOT EXISTS events (
    id ${autoId}, day CHAR(10) NOT NULL, created_at VARCHAR(24) NOT NULL, type VARCHAR(16) NOT NULL,
    path VARCHAR(200) NOT NULL, lang VARCHAR(5) NOT NULL, referrer VARCHAR(100) NOT NULL,
    source VARCHAR(100) NOT NULL, medium VARCHAR(100) NOT NULL, campaign VARCHAR(100) NOT NULL,
    device VARCHAR(16) NOT NULL, browser VARCHAR(16) NOT NULL, visitor CHAR(16) NOT NULL, slug VARCHAR(64) NOT NULL)`);
  await query(`CREATE TABLE IF NOT EXISTS access (
    id ${autoId}, created_at VARCHAR(24) NOT NULL, outcome VARCHAR(8) NOT NULL,
    device VARCHAR(16) NOT NULL, browser VARCHAR(16) NOT NULL)`);
  await query(`CREATE TABLE IF NOT EXISTS robots (
    id ${autoId}, day CHAR(10) NOT NULL, created_at VARCHAR(24) NOT NULL, name VARCHAR(32) NOT NULL,
    path VARCHAR(200) NOT NULL, ip VARCHAR(45) NOT NULL)`);
  await query("CREATE INDEX robots_day ON robots (day)").catch(() => {});
  await query(`CREATE TABLE IF NOT EXISTS shortlinks (
    slug VARCHAR(64) PRIMARY KEY, title VARCHAR(150) NOT NULL, destination VARCHAR(1000) NOT NULL,
    ios VARCHAR(1000) NOT NULL, android VARCHAR(1000) NOT NULL, fallback VARCHAR(1000) NOT NULL,
    source VARCHAR(100) NOT NULL, medium VARCHAR(100) NOT NULL, campaign VARCHAR(100) NOT NULL,
    term VARCHAR(100) NOT NULL, content VARCHAR(100) NOT NULL, expires VARCHAR(10) NOT NULL,
    max_clicks INT NOT NULL, status INT NOT NULL, enabled INT NOT NULL, created_at VARCHAR(24) NOT NULL)`);
  await query(`CREATE TABLE IF NOT EXISTS users (
    username VARCHAR(40) PRIMARY KEY, password VARCHAR(200) NOT NULL, role VARCHAR(8) NOT NULL,
    enabled INT NOT NULL, created_at VARCHAR(24) NOT NULL, envcheck VARCHAR(200) NOT NULL DEFAULT '')`);
  await query(`CREATE TABLE IF NOT EXISTS workspaces (
    id VARCHAR(40) PRIMARY KEY, name VARCHAR(80) NOT NULL, paths VARCHAR(2000) NOT NULL, created_at VARCHAR(24) NOT NULL)`);
  await query(`CREATE TABLE IF NOT EXISTS members (
    workspace VARCHAR(40) NOT NULL, username VARCHAR(40) NOT NULL, role VARCHAR(8) NOT NULL, PRIMARY KEY (workspace, username))`);
  // MySQL has no "IF NOT EXISTS" for indexes; an existing one is fine.
  await query("CREATE INDEX events_day ON events (day)").catch(() => {});
  // Added after the first release; fails harmlessly when the column is already there.
  await query("ALTER TABLE events ADD COLUMN params VARCHAR(2000) NOT NULL DEFAULT ''").catch(() => {});
  await query("ALTER TABLE events ADD COLUMN ip VARCHAR(45) NOT NULL DEFAULT ''").catch(() => {});
  await query("ALTER TABLE access ADD COLUMN ip VARCHAR(45) NOT NULL DEFAULT ''").catch(() => {});
  await query("ALTER TABLE access ADD COLUMN username VARCHAR(40) NOT NULL DEFAULT ''").catch(() => {});
  await query("ALTER TABLE shortlinks ADD COLUMN workspace VARCHAR(40) NOT NULL DEFAULT ''").catch(() => {});
  await query("ALTER TABLE events ADD COLUMN browser_lang VARCHAR(12) NOT NULL DEFAULT ''").catch(() => {});
  // Conversions reported from other websites are joined to their click by an identifier.
  for (const column of ["clid VARCHAR(32)", "goal VARCHAR(40)", "value VARCHAR(16)", "ref VARCHAR(64)"])
    await query(`ALTER TABLE events ADD COLUMN ${column} NOT NULL DEFAULT ''`).catch(() => {});
  await query("CREATE INDEX events_clid ON events (clid)").catch(() => {});
  await query("ALTER TABLE shortlinks ADD COLUMN track INT NOT NULL DEFAULT 0").catch(() => {});
  await query("ALTER TABLE shortlinks ADD COLUMN aliases VARCHAR(1400) NOT NULL DEFAULT ''").catch(() => {});
  for (const column of ["folder VARCHAR(80)", "tags VARCHAR(300)", "params VARCHAR(1000)"])
    await query(`ALTER TABLE shortlinks ADD COLUMN ${column} NOT NULL DEFAULT ''`).catch(() => {});
  // Other domains that serve the short links; a link may prefer one, and a click keeps the one it came through.
  await query("CREATE TABLE IF NOT EXISTS domains (name VARCHAR(253) PRIMARY KEY, created_at VARCHAR(24) NOT NULL)");
  await query("ALTER TABLE shortlinks ADD COLUMN domain VARCHAR(253) NOT NULL DEFAULT ''").catch(() => {});
  // A TEXT column cannot have a default, so it is empty (NULL) until the link is saved.
  await query("ALTER TABLE shortlinks ADD COLUMN alias_utms TEXT").catch(() => {});
  await query("ALTER TABLE shortlinks ADD COLUMN description TEXT").catch(() => {});
  // The alias a click came through; empty for the link's own name.
  await query("ALTER TABLE events ADD COLUMN alias VARCHAR(64) NOT NULL DEFAULT ''").catch(() => {});
  await query("ALTER TABLE events ADD COLUMN domain VARCHAR(253) NOT NULL DEFAULT ''").catch(() => {});
  return query;
}

let connection: Promise<Query> | undefined;

export const db: Query = async (sql, params) => {
  connection ??= connect().catch((error) => {
    connection = undefined;
    throw error;
  });
  return (await connection)(sql, params);
};
