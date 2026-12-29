// Server-only: each answered quiz becomes a Brevo contact, with its answers as attributes and as a CRM note.
import { brevoConfig, ensureAttributes, saveLead } from "@/lib/brevo";
import { answerKeys, labelOf, questionNames } from "../youtube-plan/content";
import type { Answers } from "./store";

// The name and email are the contact itself; the rest is stored as QUIZ_* attributes.
const keys = answerKeys.filter((key) => key !== "name" && key !== "email");
const attributeOf = (key: string) => `QUIZ_${key.toUpperCase()}`;

export async function sendToCrm(quiz: string, lang: string, answers: Answers) {
  if (!brevoConfig()) return;
  // Values are written in Spanish whatever the visitor's language, so that contacts can be filtered.
  const filled = keys.filter((key) => answers[key]).map((key) => [key, labelOf(key, answers[key], "es")] as const);
  // Every attribute is sent, so that an earlier answer does not linger beside the new ones.
  const attributes: Record<string, string> = Object.fromEntries(keys.map((key) => [attributeOf(key), ""]));
  for (const [key, value] of filled) attributes[attributeOf(key)] = value;
  attributes.QUIZ_TITLE = quiz;
  attributes.QUIZ_DATE = new Date().toISOString().slice(0, 10);
  await ensureAttributes(Object.keys(attributes));
  const lines = filled.map(([key, value]) => `${questionNames[key]?.[1] ?? key}: ${value}`);
  await saveLead({
    email: answers.email,
    name: answers.name,
    attributes,
    note: [`Cuestionario: ${quiz} (${lang})`, `Nombre: ${answers.name}`, "", ...lines].join("\n"),
  });
}
