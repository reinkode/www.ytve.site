// Server-only: each answered quiz becomes a Brevo contact, with its answers as attributes and as a CRM note.
import { brevoConfig, ensureAttributes, saveLead } from "@/lib/brevo";
import { answerKeys, labelOf, questionNames } from "../youtube-plan/content";
import { quizTypes } from "../types";
import type { Answers, Quiz } from "./store";

// The name and email are the contact itself; the rest is stored as QUIZ_* attributes.
const keys = answerKeys.filter((key) => key !== "name" && key !== "email");
const attributeOf = (key: string) => `QUIZ_${key.toUpperCase()}`;

export async function sendToCrm(quiz: Pick<Quiz, "name" | "type">, lang: string, answers: Answers) {
  if (!brevoConfig()) return;
  // Values are written in Spanish whatever the visitor's language, so that contacts can be filtered.
  const filled = keys.filter((key) => answers[key]).map((key) => [key, labelOf(key, answers[key], "es")] as const);
  // Every attribute is sent, so that an earlier answer does not linger beside the new ones.
  const attributes: Record<string, string> = Object.fromEntries(keys.map((key) => [attributeOf(key), ""]));
  for (const [key, value] of filled) attributes[attributeOf(key)] = value;
  // Where the contact comes from, and through which quiz, to filter on in Brevo.
  const origin = "Cuestionario web";
  const type = quizTypes[quiz.type]?.name.es ?? quiz.type;
  attributes.QUIZ_ORIGIN = origin;
  attributes.QUIZ_TYPE = type;
  attributes.QUIZ_TITLE = quiz.name;
  attributes.QUIZ_DATE = new Date().toISOString().slice(0, 10);
  await ensureAttributes(Object.keys(attributes));
  const lines = filled.map(([key, value]) => `${questionNames[key]?.[1] ?? key}: ${value}`);
  await saveLead({
    email: answers.email,
    name: answers.name,
    attributes,
    note: [`Origen: ${origin}`, `Cuestionario: ${quiz.name} (${lang})`, `Tipo: ${type}`, `Nombre: ${answers.name}`, "", ...lines].join("\n"),
  });
}
