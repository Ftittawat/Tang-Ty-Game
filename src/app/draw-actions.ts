"use server";

import { revalidatePath } from "next/cache";
import { cleanName, NAME_MAX, parseNames } from "@/lib/draw";
import * as store from "@/lib/draw-store";
import { requireOwner } from "@/lib/viewer";

const refresh = () => {
  revalidatePath("/draw");
  revalidatePath("/back-office/draw");
};

/** Public on purpose: works without signing in. Returns an error message, or null when someone was drawn. */
export async function drawNext(seen: number): Promise<string | null> {
  const error = store.drawNext(Number(seen));
  refresh();
  return error;
}

export type EditResult = { ok: boolean; message: string };

const LOCKED: EditResult = { ok: false, message: "กำลังจับอยู่ แก้รายชื่อไม่ได้ กด “เริ่มจับใหม่” ก่อน" };
const tooLong = (s: string): EditResult => ({ ok: false, message: `ยาวเกิน ${NAME_MAX} ตัวอักษร: ${s.slice(0, 20)}…` });

/** Owner only. One name per line; `family` (may be empty) goes to all of them. */
export async function addNames(text: string, family: string): Promise<EditResult> {
  await requireOwner();
  const names = parseNames(String(text));
  const fam = cleanName(String(family));
  if (names.length === 0) return { ok: false, message: "ใส่ชื่ออย่างน้อย 1 ชื่อ" };
  const long = [...names, fam].find((n) => n.length > NAME_MAX);
  if (long) return tooLong(long);
  const added = store.addNames(names, fam);
  refresh();
  if (added === null) return LOCKED;
  const skipped = names.length - added;
  return { ok: true, message: `เพิ่มแล้ว ${added} ชื่อ${skipped ? ` · ข้าม ${skipped} ชื่อที่มีอยู่แล้ว` : ""}` };
}

/** Owner only. Empty = no family. */
export async function setFamily(id: number, family: string): Promise<EditResult> {
  await requireOwner();
  const fam = cleanName(String(family));
  if (fam.length > NAME_MAX) return tooLong(fam);
  const done = store.setFamily(Number(id), fam);
  refresh();
  return done === null ? LOCKED : { ok: true, message: "บันทึกแล้ว" };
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
