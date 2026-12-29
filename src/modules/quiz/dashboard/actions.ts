"use server";
import { redirect } from "next/navigation";
import { allows, currentContext } from "@/modules/analytics/server/context";
import { createQuiz, deleteQuiz, deleteResponse, setQuizEnabled } from "../server/store";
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

export async function toggleQuiz(form: FormData) {
  await editor();
  await setQuizEnabled(value(form, "token"), value(form, "enabled") === "1");
  redirect(back);
}

export async function removeQuiz(form: FormData) {
  await editor();
  await deleteQuiz(value(form, "token"));
  redirect(back);
}

export async function removeResponse(form: FormData) {
  await editor();
  await deleteResponse(Number(value(form, "id")) || 0);
  redirect(back);
}
