"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { RemoteIcon, ScoreboardIcon } from "@/components/icons";
import { ghostBtn, inputCls, primaryBtn, surfaceCls } from "@/components/ui";
import { formatRoomCode, LAST_ROOM_KEY, normalizeRoomCode } from "@/lib/score";

/** The room this computer last showed, if it still exists (checked with the server). */
function useLastRoom() {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    const saved = normalizeRoomCode(localStorage.getItem(LAST_ROOM_KEY) ?? "");
    if (!saved) return;
    let cancelled = false;
    fetch(`/api/score/${saved}`, { cache: "no-store" })
      .then((res) => {
        if (cancelled) return;
        if (res.ok) setCode(saved);
        else if (res.status === 404) localStorage.removeItem(LAST_ROOM_KEY);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return code;
}

/** Pick a role: the computer opens a new room, phones join it with the code shown there. */
export function ScoreLobby() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [raw, setRaw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const lastRoom = useLastRoom();

  const create = async () => {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/score", { method: "POST" });
      if (!res.ok) throw new Error();
      const { code } = (await res.json()) as { code: string };
      router.push(`/score/${code}/display`);
    } catch {
      setError("สร้างห้องไม่สำเร็จ ลองใหม่อีกครั้ง");
      setCreating(false);
    }
  };

  const join = async (e: FormEvent) => {
    e.preventDefault();
    const code = normalizeRoomCode(raw);
    if (!code) return setError("รหัสห้องมี 6 หลัก");
    setJoining(true);
    setError(null);
    const res = await fetch(`/api/score/${code}`).catch(() => null);
    if (res?.ok) return router.push(`/score/${code}/remote`);
    setError(res?.status === 404 ? "ไม่พบห้องนี้ ตรวจรหัสบนจออีกครั้ง" : "เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง");
    setJoining(false);
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600 sm:col-span-2">{error}</p>}

      {/* Phones see the remote first; side by side on a computer, the screen comes first. */}
      <section className={`${surfaceCls} space-y-3 p-5 sm:order-2`}>
        <div className="flex items-center gap-3">
          <span className="inline-flex size-10 items-center justify-center rounded-2xl bg-[#ff9500]/12 text-[#ff9500]"><RemoteIcon className="size-5" /></span>
          <div>
            <h2 className="font-semibold">รีโมต</h2>
            <p className="text-sm text-slate-500">บนโทรศัพท์ ใส่รหัสที่ขึ้นบนจอ</p>
          </div>
        </div>
        <form onSubmit={join} className="flex gap-2">
          <input
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            inputMode="numeric"
            autoComplete="off"
            placeholder="รหัสห้อง 6 หลัก"
            aria-label="รหัสห้อง"
            className={`${inputCls} flex-1 text-lg tracking-widest tabular-nums`}
          />
          <button disabled={joining} className={primaryBtn}>{joining ? "กำลังเข้า…" : "เข้าห้อง"}</button>
        </form>
      </section>

      <section className={`${surfaceCls} space-y-3 p-5`}>
        <div className="flex items-center gap-3">
          <span className="inline-flex size-10 items-center justify-center rounded-2xl bg-sky-600/10 text-sky-600"><ScoreboardIcon className="size-5" /></span>
          <div>
            <h2 className="font-semibold">จอแสดงคะแนน</h2>
            <p className="text-sm text-slate-500">บนคอมหรือจอใหญ่ จะได้รหัสห้องไว้ให้รีโมตเข้า</p>
          </div>
        </div>
        {lastRoom && (
          <Link href={`/score/${lastRoom}/display`} className={`${primaryBtn} w-full py-2.5`}>
            กลับห้องเดิม <span className="font-bold tracking-wider tabular-nums">{formatRoomCode(lastRoom)}</span>
          </Link>
        )}
        <button type="button" onClick={create} disabled={creating} className={`${lastRoom ? ghostBtn : primaryBtn} w-full py-2.5`}>
          {creating ? "กำลังสร้างห้อง…" : "สร้างห้องใหม่"}
        </button>
      </section>
    </div>
  );
}
