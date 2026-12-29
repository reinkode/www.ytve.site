import { NextResponse, type NextRequest } from "next/server";
import { recordEvent } from "@/modules/analytics/server/analytics";
import { clientIp, createLimiter } from "@/modules/analytics/server/rate-limit";
import { isLocale, quizPath } from "../config";
import { sendToCrm } from "../server/brevo";
import { findQuiz, saveResponse, type Answers } from "../server/store";
import { answerKeys } from "../youtube-plan/content";

const isRateLimited = createLimiter(8, 10 * 60 * 1000);
const reply = (status: number) => NextResponse.json({ ok: status === 200 }, { status });

export async function POST(request: NextRequest) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return reply(403);
  if (isRateLimited(clientIp(request.headers))) return reply(429);
  const body = await request.json().catch(() => null);
  if (!body?.answers) return reply(400);

  // Only the known questions are kept, each cut to a sensible length.
  const answers: Answers = {};
  for (const key of answerKeys) {
    const value = body.answers[key];
    if (typeof value === "string" && value.trim()) answers[key] = value.trim().slice(0, 300);
  }
  const lang = isLocale(body.lang) ? body.lang : "en";
  if (body.consent !== true || !answers.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answers.email ?? "")) return reply(400);

  try {
    const quiz = await findQuiz(String(body.token ?? ""));
    if (!quiz?.enabled) return reply(404);
    await saveResponse(quiz.token, lang, answers);
    await recordEvent(request.headers, "lead", { path: quizPath(quiz.token), lang });
    // The answer is already saved here: a CRM failure is logged, not shown to the visitor.
    await sendToCrm(quiz.name, lang, answers).catch((error) => console.error("Quiz CRM error:", error instanceof Error ? error.message : error));
    return reply(200);
  } catch (error) {
    console.error("Quiz error:", error instanceof Error ? error.message : error);
    return reply(502);
  }
}
