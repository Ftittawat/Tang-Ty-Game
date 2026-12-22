"use client";

import { useEffect, useState, useTransition } from "react";
import { drawName } from "@/app/draw-actions";
import { TicketIcon } from "@/components/icons";
import { primaryBtn } from "@/components/ui";
import type { DrawName } from "@/lib/draw";

const ROLL_MS = 2500;
const TICK_MS = 90;

const cardCls = "rounded-4xl bg-white/90 shadow-lift ring-1 ring-black/4";

type Props = { drawn: DrawName[]; waiting: string[] };

/** Flips through the names still in the pot; the server picks the real one. */
function Rolling({ names }: { names: string[] }) {
  const [i, setI] = useState<number | null>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI(Math.floor(Math.random() * names.length)), TICK_MS);
    return () => clearInterval(t);
  }, [names]);
  return <span aria-hidden className="text-slate-300">{i === null ? "…" : names[i]}</span>;
}

/** Made to be read from across a room: the drawn name fills the screen. */
export function DrawMachine(props: Props) {
  // The refreshed lists can arrive before the roll ends; show the old ones until then.
  const [frozen, setFrozen] = useState<Props | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  const rolling = frozen !== null;
  const { drawn, waiting } = frozen ?? props;
  const total = drawn.length + waiting.length;
  const current = drawn.at(0);
  // While rolling, the last name is no longer on the big screen, so it moves to the history.
  const history = rolling ? drawn : drawn.slice(1);
  const finished = waiting.length === 0;

  const roll = () => {
    if (rolling || finished) return;
    setError(null);
    setFrozen(props);
    start(async () => {
      let message: string | null;
      try {
        [message] = await Promise.all([drawName(), new Promise((r) => setTimeout(r, ROLL_MS))]);
      } catch {
        message = "เชื่อมต่อไม่ได้ รีเฟรชหน้าเพื่อดูผลล่าสุดก่อนจับใหม่";
      }
      // In the same transition as the refreshed lists, so the old name never flashes back.
      start(() => {
        setError(message);
        setFrozen(null);
      });
    });
  };

  return (
    <div className="mx-auto grid max-w-[1600px] gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <section className={`${cardCls} flex min-h-[calc(100dvh-9rem)] flex-col items-center p-5 text-center sm:p-8 lg:sticky lg:top-6 lg:h-[calc(100dvh-3rem)] lg:min-h-0`}>
        <div className="flex w-full items-baseline justify-between gap-3">
          <h1 className="text-lg font-semibold text-slate-600">จับสลาก</h1>
          <p className="text-lg text-slate-600 tabular-nums">จับแล้ว {drawn.length} / {total}</p>
        </div>

        <div aria-live="polite" className="flex min-h-0 w-full flex-1 flex-col items-center justify-center overflow-hidden py-4">
          <p className="max-w-full text-[clamp(3rem,min(11vw,22dvh),11rem)] leading-[1.35] font-bold text-balance text-sky-700 wrap-break-word">
            {rolling ? (
              <><span className="sr-only">กำลังจับ…</span><Rolling names={waiting} /></>
            ) : current ? (
              current.name
            ) : (
              <span className="text-[clamp(2rem,min(6vw,7dvh),5rem)] font-semibold text-slate-400">
                {total === 0 ? "ยังไม่มีรายชื่อ" : "กดจับสลากเพื่อเริ่ม"}
              </span>
            )}
          </p>
        </div>

        {error && <p role="alert" className="mb-3 text-base text-rose-600">{error}</p>}
        {finished && !rolling ? (
          <p className="py-3 text-lg text-slate-600">
            {total === 0 ? "รอแอดมินเพิ่มชื่อในหลังบ้าน" : `จับครบ ${total} ชื่อแล้ว รอแอดมินเริ่มรอบใหม่`}
          </p>
        ) : (
          <button type="button" onClick={roll} aria-disabled={rolling} className={`${primaryBtn} w-full max-w-md py-4 text-xl aria-disabled:opacity-60`}>
            <TicketIcon className="size-6" />
            {rolling ? "กำลังจับ…" : "จับสลาก"}
          </button>
        )}
      </section>

      <section className={`${cardCls} self-start p-5 sm:p-6`}>
        <h2 className="text-xl font-semibold">ก่อนหน้านี้</h2>
        {history.length === 0 ? (
          <p className="py-6 text-center text-slate-500">ยังไม่มีชื่อก่อนหน้านี้</p>
        ) : (
          <ol className="mt-2 divide-y divide-black/[0.06]">
            {history.map((d, i) => (
              <li key={d.id} className="flex items-center gap-4 py-3">
                <span className="w-8 shrink-0 text-center text-lg text-slate-500 tabular-nums">{history.length - i}</span>
                <span className="min-w-0 text-xl leading-snug font-semibold wrap-break-word">{d.name}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
