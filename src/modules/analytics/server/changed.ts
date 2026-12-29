// After something is deleted or reset, every open view has to ask for its figures again.
import { revalidatePath } from "next/cache";
import { announce } from "./events";

export function figuresChanged() {
  revalidatePath("/dashboard", "layout");
  // The live panels keep their own figures: this tells them, in this tab and in any other.
  announce({ type: "deleted", path: "" });
}
