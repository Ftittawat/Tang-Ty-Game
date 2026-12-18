"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Confirm } from "@/components/confirm";
import { ExpandIcon, ShrinkIcon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { dangerBtn, iconBtn, primaryBtn } from "@/components/ui";
import { useScoreStream, useWakeLock } from "@/components/use-score";
import { formatRoomCode, LAST_ROOM_KEY, TEAMS, type ScoreState, type Team } from "@/lib/score";

const cardCls = "rounded-4xl bg-white/90 shadow-lift ring-1 ring-black/4";

export function LiveDot({ connected }: { connected: boolean }) {
  return (
    <span className="flex items-center gap-1.5 text-sm text-slate-500" role="status">
      <span className={`size-2.5 rounded-full ${connected ? "bg-[#34c759]" : "animate-pulse bg-[#ff9500]"}`} />
      {connected ? "เชื่อมต่อแล้ว" : "กำลังเชื่อมต่อ…"}
    </span>
  );
}

function FullscreenButton() {
  const [full, setFull] = useState(false);
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const toggle = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  const Icon = full ? ShrinkIcon : ExpandIcon;
  return (
    <button type="button" onClick={toggle} className={iconBtn} title={full ? "ออกจากเต็มจอ" : "เต็มจอ"} aria-label={full ? "ออกจากเต็มจอ" : "เต็มจอ"}>
      <Icon className="size-[18px]" />
    </button>
  );
}

/** Shown on the screen and on remotes once the room is closed (from the screen) or has expired. */
export function RoomClosed({ code, className = "" }: { code: string; className?: string }) {
  return (
    <div role="status" className={`flex flex-col items-center justify-center gap-4 p-8 text-center ${className}`}>
      <p className="text-2xl font-bold">ห้อง {formatRoomCode(code)} ถูกปิดแล้ว</p>
      <p className="text-slate-500">คะแนนของห้องนี้ถูกลบแล้ว สร้างห้องใหม่หรือใส่รหัสห้องอื่นได้ที่หน้านับคะแนน</p>
      <Link href="/score" className={`${primaryBtn} px-5 py-2.5`}>ไปหน้านับคะแนน</Link>
    </div>
  );
}

function CloseRoomButton({ code }: { code: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = async () => {
    const res = await fetch(`/api/score/${code}`, { method: "DELETE" }).catch(() => null);
    // 404: already closed (or expired), which is what we wanted anyway.
    if (!res || (!res.ok && res.status !== 404)) {
      setError("ปิดห้องไม่สำเร็จ ลองใหม่อีกครั้ง");
      return;
    }
    localStorage.removeItem(LAST_ROOM_KEY);
    router.replace("/score");
  };

  return (
    <>
      {error && <span role="alert" className="text-sm text-rose-600">{error}</span>}
      <button type="button" onClick={() => { setError(null); setConfirming(true); }} className={dangerBtn}>ปิดห้อง</button>
      {confirming && (
        <Modal title="ปิดห้อง" onClose={() => setConfirming(false)} size="max-w-md">
          <Confirm label="ปิดห้อง" onConfirm={close}>
            ห้อง {formatRoomCode(code)} และคะแนนจะถูกลบ รีโมตทุกเครื่องจะใช้รหัสนี้ไม่ได้อีก
          </Confirm>
        </Modal>
      )}
    </>
  );
}

/** The big screen: made to be read from across a room, updates the moment a remote taps. */
export function ScoreDisplay({ initial, host }: { initial: ScoreState; host: string }) {
  const { state, connected, closed } = useScoreStream(initial);
  const { code } = initial;
  useWakeLock();

  // Remembered so /score on this computer can offer "กลับห้องเดิม"; forgotten once the room is gone.
  useEffect(() => {
    if (closed) {
      if (localStorage.getItem(LAST_ROOM_KEY) === code) localStorage.removeItem(LAST_ROOM_KEY);
    } else {
      localStorage.setItem(LAST_ROOM_KEY, code);
    }
  }, [code, closed]);

  if (closed) {
    return <RoomClosed code={code} className={`${cardCls} mx-auto min-h-[calc(100dvh-2rem)] max-w-[1600px] sm:min-h-[calc(100dvh-3rem)]`} />;
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-2rem)] max-w-[1600px] flex-col gap-4 sm:min-h-[calc(100dvh-3rem)] sm:gap-6">
      <header className={`${cardCls} flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3 sm:px-6`}>
        <h1 className="text-lg font-semibold text-slate-600">นับคะแนน</h1>
        <LiveDot connected={connected} />
        <p className="ml-auto text-right text-slate-600">
          <span className="max-md:hidden">รีโมต: เปิด <span className="font-medium text-slate-900">{host}/score</span> แล้วใส่รหัส </span>
          <span className="ml-1 text-3xl font-bold tracking-wider text-slate-900 tabular-nums">{formatRoomCode(state.code)}</span>
        </p>
        <FullscreenButton />
        <CloseRoomButton code={code} />
      </header>

      <div aria-live="polite" className="grid flex-1 gap-4 sm:grid-cols-2 sm:gap-6">
        {(["a", "b"] as Team[]).map((t) => (
          <section key={t} className={`${cardCls} flex flex-col items-center justify-center gap-2 p-6 text-center`}>
            <h2 className={`text-[clamp(2rem,4vw,4.5rem)] font-bold ${TEAMS[t].text}`}>{TEAMS[t].name}</h2>
            <p className={`text-[clamp(8rem,min(26vw,55dvh),34rem)] leading-none font-bold tracking-tight tabular-nums ${TEAMS[t].text}`}>
              {state[t]}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
