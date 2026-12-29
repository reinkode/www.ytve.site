import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "./config";
import { findQuiz } from "./server/store";
import { quizTypes } from "./types";

type Props = { params: Promise<{ lang: string; token: string }> };

// A private address: kept out of search engines and never sent to other websites as a referrer.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: lang === "es" ? "Tu plan personalizado" : "Your personalised plan",
    robots: { index: false, follow: false },
    referrer: "no-referrer",
    alternates: { canonical: null, languages: {} },
    openGraph: null,
    twitter: null,
  };
}

export default async function QuizPage({ params }: Props) {
  const { lang, token } = await params;
  const quiz = isLocale(lang) ? await findQuiz(token) : undefined;
  const type = quiz?.enabled ? quizTypes[quiz.type] : undefined;
  if (!isLocale(lang) || !quiz || !type) notFound();
  return <type.Quiz token={quiz.token} initialLang={lang} />;
}
