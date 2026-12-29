// Dashboard sections that other modules of this website add to the side menu.
// Server only. When reusing the analytics module elsewhere, leave the list empty.
import type { Glyph } from "./dashboard/icons";
import type { Locale } from "./config";
import { quizText } from "@/modules/quiz/dashboard/text";
import { QuizzesView } from "@/modules/quiz/dashboard/view";

export type Section = {
  view: string;
  label: Record<Locale, string>;
  icon: Glyph;
  View: (props: { locale: Locale; canEdit: boolean }) => Promise<React.ReactNode>;
};

export const sections: Section[] = [{ view: "quizzes", label: { en: quizText.en.title, es: quizText.es.title }, icon: "quiz", View: QuizzesView }];
