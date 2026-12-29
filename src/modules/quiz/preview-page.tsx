// A quiz seen from inside the dashboard, paused or not. Nothing answered here is saved.
import { notFound, redirect } from "next/navigation";
import { currentContext } from "@/modules/analytics/server/context";
import { getLocale } from "@/modules/analytics/dashboard/locale";
import { findQuiz } from "./server/store";
import { quizTypes } from "./types";

export default async function QuizPreview({ params }: { params: Promise<{ token: string }> }) {
  const context = await currentContext();
  // The session lives under /dashboard, so this is where someone signed in can be recognised.
  if (!context || context.workspace || !context.role) redirect("/dashboard/");
  const quiz = await findQuiz((await params).token);
  const type = quiz ? quizTypes[quiz.type] : undefined;
  if (!quiz || !type) notFound();
  return <type.Quiz token={quiz.token} initialLang={await getLocale()} preview />;
}
