// Server-only: the quizzes that exist and what people answered in them.
import { randomInt } from "node:crypto";
import { db } from "@/modules/analytics/server/db";

export type Quiz = { token: string; name: string; type: string; enabled: number; created_at: string };
export type Answers = Record<string, string>;
export type Response = { id: number; created_at: string; lang: string; answers: Answers };

let tables: Promise<unknown> | undefined;

function ready() {
  return (tables ??= (async () => {
    await db(`CREATE TABLE IF NOT EXISTS quizzes (
      token VARCHAR(32) PRIMARY KEY, name VARCHAR(100) NOT NULL, type VARCHAR(32) NOT NULL,
      enabled INT NOT NULL, created_at VARCHAR(24) NOT NULL)`);
    // The answer's time in milliseconds doubles as its identifier.
    await db(`CREATE TABLE IF NOT EXISTS quiz_responses (
      id BIGINT PRIMARY KEY, token VARCHAR(32) NOT NULL, created_at VARCHAR(24) NOT NULL,
      lang VARCHAR(5) NOT NULL, answers VARCHAR(4000) NOT NULL)`);
  })().catch((error) => {
    tables = undefined;
    throw error;
  }));
}

/** 20 random characters (about 100 bits): knowing one address says nothing about another. */
function newToken() {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  return Array.from({ length: 20 }, () => alphabet[randomInt(alphabet.length)]).join("");
}

export const isToken = (value: string) => /^[a-z0-9]{20}$/.test(value);

export async function findQuiz(token: string) {
  if (!isToken(token)) return undefined;
  await ready();
  return (await db("SELECT * FROM quizzes WHERE token = ?", [token]))[0] as Quiz | undefined;
}

export async function listQuizzes() {
  await ready();
  return (await db("SELECT * FROM quizzes ORDER BY created_at DESC")) as Quiz[];
}

export async function createQuiz(name: string, type: string) {
  await ready();
  await db("INSERT INTO quizzes (token, name, type, enabled, created_at) VALUES (?, ?, ?, 0, ?)", [newToken(), name, type, new Date().toISOString()]);
}

export async function renameQuiz(token: string, name: string) {
  await ready();
  await db("UPDATE quizzes SET name = ? WHERE token = ?", [name, token]);
}

export async function setQuizEnabled(token: string, enabled: boolean) {
  await ready();
  await db("UPDATE quizzes SET enabled = ? WHERE token = ?", [enabled ? 1 : 0, token]);
}

export async function deleteQuiz(token: string) {
  await ready();
  await db("DELETE FROM quiz_responses WHERE token = ?", [token]);
  await db("DELETE FROM quizzes WHERE token = ?", [token]);
}

export async function saveResponse(token: string, lang: string, answers: Answers) {
  await ready();
  const id = Date.now() * 1000 + randomInt(1000);
  await db("INSERT INTO quiz_responses (id, token, created_at, lang, answers) VALUES (?, ?, ?, ?, ?)", [id, token, new Date().toISOString(), lang, JSON.stringify(answers)]);
}

export async function deleteResponse(id: number) {
  await ready();
  await db("DELETE FROM quiz_responses WHERE id = ?", [id]);
}

/** The latest 500 answers, by quiz. */
export async function listResponses() {
  await ready();
  const rows = await db("SELECT * FROM quiz_responses ORDER BY id DESC LIMIT 500");
  const byQuiz = new Map<string, Response[]>();
  for (const row of rows) {
    let answers: Answers = {};
    try {
      answers = JSON.parse(String(row.answers));
    } catch {
      // Unreadable row: listed with no answers so it can be deleted.
    }
    const list = byQuiz.get(String(row.token)) ?? [];
    list.push({ id: Number(row.id), created_at: String(row.created_at), lang: String(row.lang), answers });
    byQuiz.set(String(row.token), list);
  }
  return byQuiz;
}
