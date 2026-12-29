"use server";
import { redirect } from "next/navigation";
import { allows, allowsGenerally, currentContext } from "@/modules/analytics/server/context";
import { figuresChanged } from "@/modules/analytics/server/changed";
import { deleteAddress } from "@/modules/analytics/server/report";
import { isDestination, listShortlinks, resetShortlink } from "@/modules/analytics/server/shortlinks";
import { quizPath, unavailablePath } from "../config";
import { deleteLinks, isQuizAddress, linkExisting, pauseLinks, unlinkAddress, redirectLinks, resumeLinks, linksTo } from "../server/links";
import { createQuiz, deleteQuiz, deleteResponse, findQuiz, listQuizzes, renameQuiz, setQuizEnabled } from "../server/store";
import { quizTypes } from "../types";

const back = "/dashboard/?view=quizzes";

/** Quizzes belong to the whole website: they are managed outside any workspace, by who may edit. */
async function editor() {
  const context = await currentContext();
  if (!context || context.workspace || !allows(context, "edit")) redirect("/dashboard/");
  return context;
}

const value = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

export async function addQuiz(form: FormData) {
  await editor();
  const name = value(form, "name").slice(0, 100);
  const type = value(form, "type");
  if (name && Object.hasOwn(quizTypes, type)) await createQuiz(name, type);
  redirect(back);
}

export async function editQuizName(form: FormData) {
  await editor();
  const name = value(form, "name").slice(0, 100);
  if (name) await renameQuiz(value(form, "token"), name);
  redirect(back);
}

export async function toggleQuiz(form: FormData) {
  await editor();
  const token = value(form, "token");
  const enabled = value(form, "enabled") === "1";
  await setQuizEnabled(token, enabled);
  await (enabled ? resumeLinks : pauseLinks)(token);
  // Played together with "make a link": on to the link form, already filled in.
  const then = value(form, "then");
  redirect(then.startsWith("/dashboard/?") ? then : back);
}

export async function unlinkQuizAddress(form: FormData) {
  await editor();
  const token = value(form, "token");
  const destination = value(form, "destination").slice(0, 1000);
  await unlinkAddress(token, value(form, "name"), isDestination(destination) && !isQuizAddress(destination, token) ? destination : unavailablePath);
  redirect(back);
}

export async function linkQuizAddress(form: FormData) {
  await editor();
  const quiz = await findQuiz(value(form, "token"));
  if (quiz) await linkExisting(quiz.token, value(form, "slug"), Boolean(quiz.enabled));
  redirect(back);
}

export async function removeQuiz(form: FormData) {
  await editor();
  const token = value(form, "token");
  // Its short links are removed only when asked for; otherwise they are sent elsewhere.
  if (value(form, "links") === "delete") await deleteLinks(token);
  else {
    const destination = value(form, "destination").slice(0, 1000);
    await redirectLinks(token, isDestination(destination) && !isQuizAddress(destination, token) ? destination : unavailablePath);
  }
  await deleteQuiz(token);
  figuresChanged();
  redirect(back);
}

/** Forgets what was counted for one quiz, or for all of them. Answers are not statistics and stay. */
export async function removeQuizStats(form: FormData) {
  const context = await editor();
  const token = value(form, "token");
  if (!allowsGenerally(context, token ? "edit" : "purge")) redirect(back);
  const quizzes = (await listQuizzes()).filter((quiz) => !token || quiz.token === token);
  const shortlinks = await listShortlinks();
  for (const quiz of quizzes) {
    await deleteAddress(quizPath(quiz.token));
    // The clicks on its links are shown in Links too: deleted only when asked for.
    if (value(form, "links") === "delete") for (const link of linksTo(shortlinks, quiz.token)) await resetShortlink(link.slug);
  }
  // No redirect: the same view, period and quiz are drawn again.
  figuresChanged();
}

export async function removeResponse(form: FormData) {
  await editor();
  await deleteResponse(Number(value(form, "id")) || 0);
  figuresChanged();
  redirect(back);
}
