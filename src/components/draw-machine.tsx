"use client";

import { useEffect, useState, useTransition } from "react";
import { drawNext } from "@/app/draw-actions";
import { TicketIcon } from "@/components/icons";
import { primaryBtn } from "@/components/ui";

const ROLL_MS = 2500;
const TICK_MS = 90;

const cardCls = "rounded-4xl bg-white/90 shadow-lift ring-1 ring-black/4";
/** One height for every name, so the page holds still while names flip by. */
const bigCls = "flex min-h-[min(38dvh,40cqw)] items-center justify-center";
const lineCls = "text-[clamp(1.5rem,min(4.5vw,6dvh),3.5rem)] leading-[1.4] font-semibold";

type Props = {
  names: string[];
  /** In draw order: each one gets the gift of the one after. The starter comes up again at the end. */
  turns: string[];
  /** Whether a round can start with these people. */
  ready: boolean;
};

/** Flips through everyone's name for show, so it gives nothing away; the server picks the real one. */
function Rolling({ names }: { names: string[] }) {
  const [i, setI] = useState<number | null>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI(Math.floor(Math.random() * names.length)), TICK_MS);
    return () => clearInterval(t);
  }, [names]);
  return <span aria-hidden className="contents"><BigName name={i === null ? "…" : names[i]} className="text-slate-300" /></span>;
}

/** Thai vowels and tone marks above or below a letter take no width. */
const width = (word: string) => word.replace(/\p{M}/gu, "").length;

/** As big as fits: the longest word on one line, and every word on its own line at worst. */
function BigName({ name, className = "text-sky-700" }: { name: string; className?: string }) {
  const words = name.split(" ");
  const perLine = [24, 14, 9][Math.min(words.length, 3) - 1];
  const perWord = Math.round(140 / Math.max(...words.map(width), 1));
  return (
    <span style={{ fontSize: `max(1.75rem, min(12rem, ${perLine}dvh, ${perWord}cqw))` }} className={`leading-[1.35] font-bold ${className}`}>
      {name}
    </span>
  );
}

/** Made to be read from across a room: the gift's owner, who also draws next, fills the screen. */
export function DrawMachine(props: Props) {
  // The refreshed turns can arrive before the roll ends; show the old ones until then.
  const [frozen, setFrozen] = useState<Props | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  const rolling = frozen !== null;
  const { names, turns, ready } = frozen ?? props;
  const last = turns.at(-1);
  const giver = turns.at(-2);
  const pairs = turns.slice(1).map((to, i) => ({ from: turns[i], to }));
  const finished = turns.length > names.length;
  // While rolling, the last pair is no longer on the big screen, so it moves to the history.
  const history = (rolling ? pairs : pairs.slice(0, -1)).reverse();

  const roll = () => {
    if (rolling || finished) return;
    setError(null);
    setFrozen(props);
    start(async () => {
      let message: string | null;
      try {
        [message] = await Promise.all([drawNext(turns.length), new Promise((r) => setTimeout(r, ROLL_MS))]);
      } catch {
        message = "เชื่อมต่อไม่ได้ รีเฟรชหน้าเพื่อดูผลล่าสุดก่อนจับใหม่";
      }
      // In the same transition as the refreshed turns, so the old pair never flashes back.
      start(() => {
        setError(message);
        setFrozen(null);
      });
    });
  };

  const stage = () => {
    if (rolling) {
      return (
        <>
          <p className={lineCls}>{last ? <>{last} <span className="text-slate-500">ได้ของ…</span></> : <span className="text-slate-500">คนเริ่มจับคือ…</span>}</p>
          <p className={bigCls}><Rolling names={names} /></p>
        </>
      );
    }
    if (!last) {
      return (
        <p className={`${lineCls} text-slate-500`}>
          {names.length === 0 ? "ยังไม่มีรายชื่อ" : ready ? "มาสุ่มกันว่าใครจะได้จับเป็นคนแรก" : "รายชื่อยังไม่พร้อมจับ"}
        </p>
      );
    }
    if (!giver) {
      return (
        <>
          <p className={`${lineCls} text-slate-500`}>คนเริ่มจับคือ</p>
          <p className={bigCls}><BigName name={last} /></p>
        </>
      );
    }
    return (
      <>
        <p className={lineCls}>{giver} <span className="text-slate-500">ได้ของ</span></p>
        <p className={bigCls}><BigName name={last} /></p>
        {!finished && <p className="mt-2 text-[clamp(1.125rem,2.5vw,1.75rem)] text-slate-600">คนต่อไปที่จับคือ {last}</p>}
      </>
    );
  };

  return (
    <div className="mx-auto grid max-w-[1600px] grid-cols-[minmax(0,1fr)] gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <section className={`${cardCls} flex min-h-[calc(100dvh-9rem)] flex-col items-center p-5 text-center sm:p-8 lg:sticky lg:top-6 lg:h-[calc(100dvh-3rem)] lg:min-h-0`}>
        <div className="flex w-full items-baseline justify-between gap-3">
          <h1 className="text-lg font-semibold text-slate-600">จับสลากของขวัญ</h1>
          <p className="text-lg text-slate-600 tabular-nums">จับแล้ว {pairs.length} / {names.length} คน</p>
        </div>

        <div aria-live="polite" className="@container flex min-h-0 w-full flex-1 flex-col items-center justify-center overflow-hidden py-4 text-balance wrap-break-word *:max-w-full">
          {stage()}
        </div>

        {error && <p role="alert" className="mb-3 text-base text-rose-600">{error}</p>}
        {finished ? (
          <p className="py-3 text-lg text-slate-600">ครบทุกคนแล้ว ทุกคนได้ของขวัญคนละชิ้น</p>
        ) : !last && !ready ? (
          <p className="py-3 text-lg text-slate-600">รอแอดมินจัดรายชื่อในหลังบ้าน</p>
        ) : (
          <button type="button" onClick={roll} aria-disabled={rolling} className={`${primaryBtn} w-full max-w-md py-4 text-xl aria-disabled:opacity-60`}>
            <TicketIcon className="size-6 shrink-0" />
            <span className="min-w-0 truncate leading-normal">{rolling ? "กำลังสุ่ม…" : last ? `${last} จับสลาก` : "สุ่มคนเริ่มจับ"}</span>
          </button>
        )}
      </section>

      <section className={`${cardCls} self-start p-5 sm:p-6`}>
        <h2 className="text-xl font-semibold">ใครได้ของใคร</h2>
        {history.length === 0 ? (
          <p className="py-6 text-center text-slate-500">ยังไม่มีคู่ก่อนหน้านี้</p>
        ) : (
          <ol className="mt-2 divide-y divide-black/[0.06]">
            {history.map((p) => (
              <li key={p.from} className="py-3 wrap-break-word">
                <span className="block text-base text-slate-600">{p.from} ได้ของ</span>
                <span className="block text-xl leading-snug font-semibold">{p.to}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
