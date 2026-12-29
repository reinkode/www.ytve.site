// Every kind of quiz the module can publish. A new one is a folder like youtube-plan and a line here.
import type { Locale } from "./config";
import { Wizard } from "./youtube-plan/wizard";

export const quizTypes: Record<string, { name: Record<Locale, string>; Quiz: React.ComponentType<{ token: string; initialLang: Locale }> }> = {
  "youtube-plan": { name: { en: "YouTube diagnosis and 90-day plan", es: "Diagnóstico de YouTube y plan de 90 días" }, Quiz: Wizard },
};
