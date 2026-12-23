"use client";

import { useState, useTransition } from "react";
import { addNames, deleteName, resetDraw, setFamily, type EditResult } from "@/app/draw-actions";
import { Confirm } from "@/components/confirm";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { dangerBtn, fieldCls, inputCls, labelCls, primaryBtn, surfaceCls } from "@/components/ui";
import { cleanName, NAME_MAX, setupProblem, type Person } from "@/lib/draw";

const FAMILY_LIST = "families";

const attempt = async (action: () => Promise<EditResult>): Promise<EditResult> => {
  try {
    return await action();
  } catch {
    return { ok: false, message: "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง" };
  }
};

function AddNames() {
  const [text, setText] = useState("");
  const [family, setFamilyText] = useState("");
  const [result, setResult] = useState<EditResult | null>(null);
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      const r = await attempt(() => addNames(text, family));
      start(() => {
        setResult(r);
        if (r.ok) {
          setText("");
          setFamilyText("");
        }
      });
    });

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className={`${surfaceCls} space-y-3 p-5`}>
      <div>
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
      </div>
      <div>
        <label htmlFor="family" className={labelCls}>ครอบครัวของทุกชื่อด้านบน (ไม่ใส่ก็ได้)</label>
        <input
          id="family"
          list={FAMILY_LIST}
          value={family}
          maxLength={NAME_MAX}
          disabled={pending}
          autoComplete="off"
          onChange={(e) => setFamilyText(e.target.value)}
          placeholder="เช่น บ้านสมชาย"
          className={inputCls}
        />
      </div>
      <div className="flex items-center justify-between gap-3">
        <p role="status" className={`text-sm ${result && !result.ok ? "text-rose-600" : "text-slate-600"}`}>{result?.message}</p>
        <button disabled={pending || !text.trim()} className={`${primaryBtn} shrink-0`}>
          <PlusIcon className="size-4" />เพิ่มชื่อ
        </button>
      </div>
    </form>
  );
}

/** Saves when the field is left or Enter is pressed. */
function FamilyField({ person, locked }: { person: Person; locked: boolean }) {
  const [text, setText] = useState(person.family);
  const [result, setResult] = useState<EditResult | null>(null);
  const [pending, start] = useTransition();

  const save = () => {
    const family = cleanName(text);
    setText(family);
    if (family === person.family) return;
    start(async () => {
      const r = await attempt(() => setFamily(person.id, family));
      start(() => {
        setResult(r);
        if (!r.ok) setText(person.family);
      });
    });
  };

  return (
    <div className="w-36 shrink-0 sm:w-52">
      <input
        aria-label={`ครอบครัวของ ${person.name}`}
        list={FAMILY_LIST}
        value={text}
        maxLength={NAME_MAX}
        disabled={locked || pending}
        autoComplete="off"
        placeholder="ไม่มีครอบครัว"
        onChange={(e) => { setText(e.target.value); setResult(null); }}
        onBlur={save}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) e.currentTarget.blur(); }}
        className={`${fieldCls} w-full`}
      />
      <p role="status" className={`text-xs ${result?.ok ? "text-slate-600" : "text-rose-600"} ${result ? "mt-1" : ""}`}>{result?.message}</p>
    </div>
  );
}

function Families({ people }: { people: Person[] }) {
  const families = new Map<string, string[]>();
  for (const p of people) if (p.family) families.set(p.family, [...(families.get(p.family) ?? []), p.name]);
  return (
    <>
      <datalist id={FAMILY_LIST}>{[...families.keys()].map((f) => <option key={f} value={f} />)}</datalist>
      {families.size > 0 && (
        <section className="space-y-2">
          <h2 className="px-1 text-sm font-semibold text-slate-600">ครอบครัว · คนในบ้านเดียวกันจะไม่ได้ของกันเอง</h2>
          <ul className={`${surfaceCls} divide-y divide-black/[0.05] px-5`}>
            {[...families].map(([family, names]) => (
              <li key={family} className="py-3 text-sm wrap-break-word">
                <span className="font-semibold">{family}</span>
                <span className="text-slate-600"> · {names.join(", ")}</span>
                {names.length === 1 && <span className="block text-xs text-slate-600">มีคนเดียว ยังไม่มีผล ถ้าควรมีคนอื่นด้วย ตรวจว่าสะกดชื่อครอบครัวตรงกัน</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export function DrawManager({ people, turns }: { people: Person[]; turns: Person[] }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState<Person | null>(null);
  const locked = turns.length > 0;
  const pairs = Math.max(0, turns.length - 1);
  const problem = people.length > 0 && !locked ? setupProblem(people) : null;

  return (
    <>
      {locked ? (
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h2 className="text-sm font-semibold text-slate-600">ผลการจับ · {pairs} จาก {people.length} คน</h2>
            <button onClick={() => setConfirming(true)} className={`${dangerBtn} px-2.5 py-1.5 text-xs`}>เริ่มจับใหม่</button>
          </div>
          <div className={`${surfaceCls} px-5 py-3 text-sm`}>
            <p>คนเริ่มจับ: <span className="font-semibold">{turns[0].name}</span></p>
            {pairs > 0 && (
              <ol className="mt-3 divide-y divide-black/[0.05] border-t border-black/[0.05]">
                {turns.slice(1).map((p, i) => (
                  <li key={i} className="py-2.5 wrap-break-word">
                    {turns[i].name} <span className="text-slate-600">ได้ของ</span> <span className="font-semibold">{p.name}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <p className="px-1 text-xs text-slate-600">แก้รายชื่อและครอบครัวไม่ได้ระหว่างจับ กด “เริ่มจับใหม่” ก่อน</p>
        </section>
      ) : (
        <AddNames />
      )}
      {problem && <p role="alert" className="rounded-2xl bg-[#ff3b30]/10 px-4 py-3 text-sm text-[#b3261e]">{problem}</p>}
      <Families people={people} />
      <section className="space-y-2">
        <h2 className="px-1 text-sm font-semibold text-slate-600">รายชื่อ · {people.length} คน</h2>
        {people.length === 0 ? (
          <p className={`${surfaceCls} px-4 py-10 text-center text-sm text-slate-500`}>ยังไม่มีชื่อ เพิ่มชื่อด้านบนได้เลย</p>
        ) : (
          <ul className={`${surfaceCls} divide-y divide-black/[0.05] px-5`}>
            {people.map((p) => (
              <li key={p.id} className="flex items-center gap-2 py-2">
                <span className="min-w-0 flex-1 text-sm wrap-break-word">{p.name}</span>
                <FamilyField person={p} locked={locked} />
                <button type="button" disabled={locked} onClick={() => setDeleting(p)} aria-label={`ลบ ${p.name}`} className={`${dangerBtn} shrink-0 px-2.5`}>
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
            ผลที่จับไปแล้วจะถูกล้างและกู้คืนไม่ได้ ต้องสุ่มคนเริ่มใหม่ ส่วนรายชื่อและครอบครัวยังอยู่ครบ
          </Confirm>
        </Modal>
      )}
      {deleting && (
        <Modal title="ลบชื่อ" onClose={() => setDeleting(null)} size="max-w-md">
          <Confirm label="ลบชื่อ" onConfirm={() => deleteName(deleting.id)}>
            ลบ “{deleting.name}” ออกจากรายชื่อ?
          </Confirm>
        </Modal>
      )}
    </>
  );
}
