"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Confirm } from "@/components/confirm";
import { ChevronLeftIcon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { LiveDot, RoomClosed } from "@/components/score-display";
import { dangerBtn, ghostBtn, inputCls, surfaceCls } from "@/components/ui";
import { useScoreStream, useWakeLock } from "@/components/use-score";
import { DELTA_MAX, formatRoomCode, TEAMS, type ScoreEvent, type ScoreState, type Team } from "@/lib/score";

/** A tap not yet confirmed by the server. `sentAs` = the request it went out in (taps can share one). */
type Pending = ({ kind: "add"; team: Team; delta: number } | { kind: "reset" }) & { sentAs?: string };

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** What the remote shows: the server's score with the taps still on their way played on top. */
function project(state: ScoreState, pending: Pending[]) {
  let { a, b } = state;
  for (const p of pending) {
    if (p.kind === "reset") a = b = 0;
    else if (p.team === "a") a += p.delta;
    else b += p.delta;
  }
  return { a, b };
}

/**
 * Taps change the number on the phone at once and go out in order, one request at a time; taps made
 * while a request is out are summed into the next one, so fast tapping never piles up requests.
 */
function useRemote(initial: ScoreState) {
  const queue = useRef<Pending[]>([]);
  const busy = useRef(false);
  const [pending, setPending] = useState<Pending[]>([]);
  const [error, setError] = useState<string | null>(null);

  const settle = useCallback((sentAs: string) => {
    if (!queue.current.some((p) => p.sentAs === sentAs)) return;
    queue.current = queue.current.filter((p) => p.sentAs !== sentAs);
    setPending(queue.current);
  }, []);

  // The stream often brings our own change before the HTTP reply does: drop the tap then, not later.
  const onEvent = useCallback((e: ScoreEvent) => !e.closed && e.opId && settle(e.opId), [settle]);
  const { state, connected, closed, accept } = useScoreStream(initial, onEvent);
  const code = initial.code;

  /** Sends what's queued, one request at a time, until nothing is left. Only one runs at once. */
  const pump = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      for (;;) {
        const unsent = queue.current.filter((p) => !p.sentAs);
        const first = unsent[0];
        if (!first) return;
        const sentAs = newId();
        let body: object | null = null;
        if (first.kind === "reset") {
          first.sentAs = sentAs;
          body = { action: "reset" };
        } else {
          let delta = 0;
          for (const p of unsent) {
            if (p.kind !== "add" || p.team !== first.team) break;
            p.sentAs = sentAs;
            delta += p.delta;
          }
          // +1 then −1 before anything went out: nothing to send.
          if (delta !== 0) body = { action: "add", team: first.team, delta };
        }
        if (body) {
          try {
            const res = await fetch(`/api/score/${code}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...body, opId: sentAs }),
            });
            if (res.ok) accept((await res.json()) as ScoreState);
            else setError(res.status === 404 ? "ไม่พบห้องนี้แล้ว กลับไปใส่รหัสใหม่" : "ส่งคะแนนไม่สำเร็จ ลองกดใหม่อีกครั้ง");
          } catch {
            setError("เชื่อมต่อไม่ได้ ลองกดใหม่อีกครั้ง");
          }
        }
        settle(sentAs);
      }
    } finally {
      busy.current = false;
    }
  }, [accept, code, settle]);

  const push = useCallback((p: Pending) => {
    setError(null);
    queue.current = [...queue.current, p];
    setPending(queue.current);
    navigator.vibrate?.(8);
    void pump();
  }, [pump]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 4000);
    return () => clearTimeout(t);
  }, [error]);

  return {
    score: project(state, pending),
    connected,
    closed,
    error,
    add: (team: Team, delta: number) => push({ kind: "add", team, delta }),
    reset: () => push({ kind: "reset" }),
  };
}

const bigBtn = "inline-flex h-16 items-center justify-center rounded-2xl text-2xl font-bold tabular-nums transition active:scale-[0.97] touch-manipulation select-none";

function TeamCard({ team, score, add }: { team: Team; score: number; add: (team: Team, delta: number) => void }) {
  const t = TEAMS[team];
  const [amount, setAmount] = useState("");
  const n = Number(amount);
  const valid = Number.isInteger(n) && n > 0 && n <= DELTA_MAX;

  const submit = (sign: 1 | -1) => (e?: FormEvent) => {
    e?.preventDefault();
    if (!valid) return;
    add(team, sign * n);
    setAmount("");
  };

  return (
    <section className={`${surfaceCls} space-y-4 p-4`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={`text-xl font-bold ${t.text}`}>{t.name}</h2>
        <p className={`text-6xl leading-none font-bold tracking-tight tabular-nums ${t.text}`}>{score}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => add(team, -1)} className={`${bigBtn} bg-black/[0.05] text-slate-700 hover:bg-black/[0.08]`} aria-label={`${t.name} ลบ 1 คะแนน`}>
          −1
        </button>
        <button type="button" onClick={() => add(team, 1)} className={`${bigBtn} ${t.bg} text-white shadow-card`} aria-label={`${t.name} บวก 1 คะแนน`}>
          +1
        </button>
      </div>
      <form onSubmit={submit(1)} className="flex gap-2">
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
          inputMode="numeric"
          placeholder="ใส่คะแนนเอง"
          aria-label={`คะแนนที่จะบวกหรือลบให้${t.name}`}
          className={`${inputCls} flex-1`}
        />
        <button type="button" disabled={!valid} onClick={submit(-1)} className={`${ghostBtn} px-4`}>ลบ</button>
        <button type="submit" disabled={!valid} className={`${ghostBtn} px-4 ${t.text}`}>บวก</button>
      </form>
    </section>
  );
}

/** The phone in someone's hand: big buttons, the number changes the moment it's tapped. */
export function ScoreRemote({ initial }: { initial: ScoreState }) {
  const { score, connected, closed, error, add, reset } = useRemote(initial);
  const [confirming, setConfirming] = useState(false);
  useWakeLock();

  if (closed) return <RoomClosed code={initial.code} className={`${surfaceCls} mx-auto mt-8 max-w-md`} />;

  return (
    <div className="mx-auto max-w-md space-y-4">
      <header className="flex items-center gap-3 px-1">
        <Link href="/score" className="-ml-1 inline-flex items-center gap-0.5 text-sm font-medium text-sky-600" aria-label="เปลี่ยนห้อง">
          <ChevronLeftIcon className="size-4" />
          ห้อง <span className="font-bold tracking-wider tabular-nums">{formatRoomCode(initial.code)}</span>
        </Link>
        <span className="ml-auto"><LiveDot connected={connected} /></span>
      </header>

      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</p>}

      <TeamCard team="a" score={score.a} add={add} />
      <TeamCard team="b" score={score.b} add={add} />

      <button type="button" onClick={() => setConfirming(true)} className={`${dangerBtn} w-full py-3`}>
        รีเซ็ตคะแนน
      </button>

      {confirming && (
        <Modal title="รีเซ็ตคะแนน" onClose={() => setConfirming(false)} size="max-w-md">
          <Confirm label="รีเซ็ต" onConfirm={async () => reset()}>
            คะแนนของทั้งสองทีมจะกลับเป็น 0 ทุกจอที่เปิดห้องนี้อยู่
          </Confirm>
        </Modal>
      )}
    </div>
  );
}
