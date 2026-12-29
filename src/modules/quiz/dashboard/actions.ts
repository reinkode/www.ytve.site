"use server";
import { redirect } from "next/navigation";
import { allows, currentContext } from "@/modules/analytics/server/context";
import { isDestination } from "@/modules/analytics/server/shortlinks";
import { unavailablePath } from "../config";
import { deleteLinks, isQuizAddress, linkExisting, pauseLinks, unlinkAddress, redirectLinks, resumeLinks } from "../server/links";
import { createQuiz, deleteQuiz, deleteResponse, findQuiz, renameQuiz, setQuizEnabled } from "../server/store";
import { quizTypes } from "../types";

const back = "/dashboard/?view=quizzes";

/** Quizzes belong to the whole website: they are managed outside any workspace, by who may edit. */
async function editor() {
  const context = await currentContext();
  if (!context || context.workspace || !allows(context, "edit")) redirect("/dashboard/");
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
  redirect(back);
}

export async function removeResponse(form: FormData) {
  await editor();
  await deleteResponse(Number(value(form, "id")) || 0);
  redirect(back);
}
