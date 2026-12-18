"use server";

import { revalidatePath } from "next/cache";
import * as store from "@/lib/bingo-store";
import { requireOwner } from "@/lib/viewer";

const refresh = () => {
  revalidatePath("/bingo");
  revalidatePath("/back-office/bingo");
};

/** Public on purpose: works without signing in. Returns an error message, or null when a number was drawn. */
export async function drawBingo(): Promise<string | null> {
  const ok = store.drawBingo();
  refresh();
  return ok ? null : "สุ่มครบทุกเลขแล้ว รอแอดมินรีเซ็ตก่อนนะ";
}

/** Owner only. */
export async function resetBingo() {
  await requireOwner();
  store.resetBingo();
  refresh();
}
