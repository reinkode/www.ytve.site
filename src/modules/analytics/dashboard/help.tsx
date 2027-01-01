// The "i" next to a section: opens a box saying how it works, what can happen and how to use it.
// A native popover: it needs no script, and closes with Esc or a click outside.
import { useId } from "react";
import type { Locale } from "../config";
import { fieldHeadings, helpHeadings, helpTopics, type HelpTopic } from "./help-text";

export function Help({ topic, locale }: { topic: HelpTopic; locale: Locale }) {
  const id = useId();
  const [title, ...parts] = helpTopics[topic][locale];
  const headings = topic.startsWith("utm_") ? fieldHeadings[locale] : helpHeadings[locale].parts;
  return (
    <>
      <button type="button" popoverTarget={id} aria-label={`${title}: ${helpHeadings[locale].open}`} title={helpHeadings[locale].open}
        className="ml-2 inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-navy/30 bg-white align-middle font-sans text-sm font-bold normal-case text-navy hover:border-brand hover:text-brand">
        i
      </button>
      <span id={id} popover="auto" className="m-auto max-h-[85vh] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-navy/20 bg-white p-5 text-left font-sans text-base font-normal tracking-normal text-navy normal-case shadow-2xl backdrop:bg-navy/40">
        <span className="block text-xl font-bold">{title}</span>
        {parts.map((text, index) => (
          <span key={index} className="mt-3 block">
            <span className="block text-sm font-bold text-brand uppercase">{headings[index]}</span>
            <span className="block">{text}</span>
          </span>
        ))}
        <button type="button" popoverTarget={id} popoverTargetAction="hide" className="mt-4 cursor-pointer rounded-md border-2 border-navy bg-navy px-4 py-2 text-white">{helpHeadings[locale].close}</button>
      </span>
    </>
  );
}
