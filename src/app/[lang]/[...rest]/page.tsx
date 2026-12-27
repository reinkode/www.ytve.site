import { notFound } from "next/navigation";

// Any unknown URL under a language shows the localized 404 page.
export default function CatchAll() {
  notFound();
}
