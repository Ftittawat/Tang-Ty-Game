"use client";

import { useState, useTransition } from "react";
import { addNames, deleteName, resetDraw, type AddNamesResult } from "@/app/draw-actions";
import { Confirm } from "@/components/confirm";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { dangerBtn, inputCls, labelCls, pillCls, primaryBtn, surfaceCls } from "@/components/ui";
import type { DrawName } from "@/lib/draw";

function AddNames() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<AddNamesResult | null>(null);
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      let r: AddNamesResult;
      try {
        r = await addNames(text);
      } catch {
        r = { ok: false, message: "เพิ่มไม่สำเร็จ ลองใหม่อีกครั้ง" };
      }
      start(() => {
        setResult(r);
        if (r.ok) setText("");
      });
    });

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className={`${surfaceCls} p-5`}>
      <label htmlFor="names" className={labelCls}>เพิ่มชื่อ (บรรทัดละ 1 ชื่อ)</label>
      <textarea
        id="names"
        rows={4}
        value={text}
        disabled={pending}
        onChange={(e) => { setText(e.target.value); setResult(null); }}
        placeholder={"สมชาย\nสมหญิง"}
        className={inputCls}
      />
      <div className="mt-3 flex items-center justify-between gap-3">
        <p role="status" className={`text-sm ${result && !result.ok ? "text-rose-600" : "text-slate-600"}`}>{result?.message}</p>
        <button disabled={pending || !text.trim()} className={`${primaryBtn} shrink-0`}>
          <PlusIcon className="size-4" />เพิ่มชื่อ
        </button>
      </div>
    </form>
  );
}

export function DrawManager({ names }: { names: DrawName[] }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState<DrawName | null>(null);
  const drawn = names.filter((n) => n.drawn_at).length;

  return (
    <>
      <AddNames />
      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="text-sm font-semibold text-slate-600">รายชื่อ · จับแล้ว {drawn} จาก {names.length} ชื่อ</h2>
          <button disabled={drawn === 0} onClick={() => setConfirming(true)} className={`${dangerBtn} px-2.5 py-1.5 text-xs`}>
            เริ่มจับใหม่
          </button>
        </div>
        {names.length === 0 ? (
          <p className={`${surfaceCls} px-4 py-10 text-center text-sm text-slate-500`}>ยังไม่มีชื่อ เพิ่มชื่อด้านบนได้เลย</p>
        ) : (
          <ul className={`${surfaceCls} divide-y divide-black/[0.05] px-5`}>
            {names.map((n) => (
              <li key={n.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 text-sm wrap-break-word">{n.name}</span>
                {n.drawn_at && <span className={`${pillCls} shrink-0 bg-black/[0.05] text-slate-600`}>จับแล้ว</span>}
                <button type="button" onClick={() => setDeleting(n)} aria-label={`ลบ ${n.name}`} className={`${dangerBtn} shrink-0 px-2.5`}>
                  <TrashIcon className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      {confirming && (
        <Modal title="เริ่มจับใหม่" onClose={() => setConfirming(false)} size="max-w-md">
          <Confirm label="เริ่มจับใหม่" onConfirm={resetDraw}>
            ผลที่จับไปแล้ว {drawn} ชื่อจะถูกล้างและกู้คืนไม่ได้ ทุกชื่อจะกลับมาจับได้ใหม่ ส่วนรายชื่อยังอยู่ครบ
          </Confirm>
        </Modal>
      )}
      {deleting && (
        <Modal title="ลบชื่อ" onClose={() => setDeleting(null)} size="max-w-md">
          <Confirm label="ลบชื่อ" onConfirm={() => deleteName(deleting.id)}>
            ลบ “{deleting.name}” ออกจากรายชื่อ{deleting.drawn_at ? " และออกจากผลที่จับไปแล้ว" : ""}?
          </Confirm>
        </Modal>
      )}
    </>
  );
}
