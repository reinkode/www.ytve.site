// Dashboard sections that other modules of this website add to the side menu.
// Server only. When reusing the analytics module elsewhere, leave the list empty.
import type { Glyph } from "./dashboard/icons";
import type { Locale } from "./config";
import type { Period } from "./shared/period";
import { quizText } from "@/modules/quiz/dashboard/text";
import { QuizzesView } from "@/modules/quiz/dashboard/view";

/** What a section needs to show statistics like the general ones. */
export type SectionStats = {
  zone: string; period: Period; query: Record<string, string | undefined>;
  /** May delete everything, not only one item. */
  canPurge: boolean;
  showIps: boolean; canSeeIps: boolean; showBots: boolean; eye: React.ReactNode; bot: React.ReactNode;
};

export type Section = {
  view: string;
  label: Record<Locale, string>;
  icon: Glyph;
  View: (props: { locale: Locale; canEdit: boolean; stats: SectionStats }) => Promise<React.ReactNode>;
};

export const sections: Section[] = [{ view: "quizzes", label: { en: quizText.en.title, es: quizText.es.title }, icon: "quiz", View: QuizzesView }];
