"use server";

import { revalidatePath } from "next/cache";
import { NAME_MAX, parseNames } from "@/lib/draw";
import * as store from "@/lib/draw-store";
import { requireOwner } from "@/lib/viewer";

const refresh = () => {
  revalidatePath("/draw");
  revalidatePath("/back-office/draw");
};

/** Public on purpose: works without signing in. Returns an error message, or null when a name was drawn. */
export async function drawName(): Promise<string | null> {
  const ok = store.drawName();
  refresh();
  return ok ? null : "ไม่มีชื่อเหลือให้จับแล้ว รอแอดมินเพิ่มชื่อหรือรีเซ็ตก่อนนะ";
}

export type AddNamesResult = { ok: boolean; message: string };

/** Owner only. One name per line. */
export async function addNames(text: string): Promise<AddNamesResult> {
  await requireOwner();
  const names = parseNames(String(text));
  if (names.length === 0) return { ok: false, message: "ใส่ชื่ออย่างน้อย 1 ชื่อ" };
  const long = names.find((n) => n.length > NAME_MAX);
  if (long) return { ok: false, message: `ชื่อยาวเกิน ${NAME_MAX} ตัวอักษร: ${long.slice(0, 20)}…` };
  const added = store.addNames(names);
  refresh();
  const skipped = names.length - added;
  return { ok: true, message: `เพิ่มแล้ว ${added} ชื่อ${skipped ? ` · ข้าม ${skipped} ชื่อที่มีอยู่แล้ว` : ""}` };
}

/** Owner only. */
export async function deleteName(id: number) {
  await requireOwner();
  store.deleteName(Number(id));
  refresh();
}

/** Owner only. */
export async function resetDraw() {
  await requireOwner();
  store.resetDraw();
  refresh();
}
